const Events = (() => {
  const cfg = Config.events;

  // 事件只提供内容与效果，弹窗统一处理选择、结果和后续流程。
  function show({ title, description, draw, options, resultMs = cfg.resultMs }, done) {
    const dialog = document.createElement('dialog');
    dialog.className = 'road';
    dialog.innerHTML = '<h2></h2><canvas width="160" height="160"></canvas><p></p><div></div>';
    dialog.querySelector('h2').textContent = title;
    const caption = dialog.querySelector('p');
    caption.textContent = description;
    draw(dialog.querySelector('canvas'));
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
      button.disabled = !!option.disabled;
      button.onclick = async event => {
        event.stopPropagation();
        if (resolved) return;
        resolved = true;
        buttons.replaceChildren();
        const result = await option.effect(dialog.querySelector('canvas'));
        UI.rebuildHearts();
        if (!result) return advance();
        caption.textContent = result.text || result;
        if (result.delta) buttons.textContent = '理智 ' + (result.delta > 0 ? '+' : '−') + Math.abs(result.delta);
        dialog.onclick = advance;
        timer = setTimeout(advance, resultMs);
      };
      buttons.append(button);
    }
    dialog.oncancel = event => event.preventDefault();
    document.body.append(dialog);
    dialog.showModal();
  }

  // 同一部位按配置对象比较，重复装备不再结算。
  function gear() {
    const { slot, item } = Gear.roll();
    const current = Game.gear[slot];
    const unit = { head: '顶', weapon: '把', shield: '面' }[slot];
    const describe = piece => piece.name + '（' + Gear.effect(piece) + '）';
    const duplicate = current === item;
    return {
      title: '路边发现了一' + unit + item.name + '！',
      draw: canvas => GearArt.icon(canvas, slot, item),
      description: duplicate ? '已经有了' :
        '当前：' + (current ? describe(current) : '无') + ' → ' + describe(item),
      options: duplicate ? [{ label: '继续', effect: () => null }] : [
        { label: '装上', effect() {
          Gear.equip(slot, item);
          GearArt.refresh();
          return '装上了' + item.name + '：' + Gear.effect(item);
        } },
        { label: '不要', effect: () => '留下了' + item.name }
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
  function food() {
    return {
      title: '一只还冒着热气的鸡腿', draw: drumstick,
      description: '吃掉可以恢复 ' + cfg.heal + ' 点血量。',
      options: [
        { label: '吃掉', effect() {
          const gain = Math.min(cfg.heal, Game.maxHp - Game.hp);
          Game.hp += gain;
          const pink = Princess.heal();
          if (pink) return '恢复了 ' + gain + ' 点血量，公主恢复了 ' + pink + ' 点血量';
          return gain ? '恢复了 ' + gain + ' 点血量' : '已经吃饱了';
        } },
        { label: '不要', effect: () => '留下了鸡腿' }
      ]
    };
  }

  // Boss 掉落优先，调试事件只替换普通关的随机抽取。
  function afterReward(done) {
    if (Game.spec.rule || Game.spec.final) return done();
    const key = Config.story.levels[Game.level];
    const proceed = () => key ? StoryEvents.show(key, done) : done();
    if (Game.spec.boss) return show(gear(), proceed);
    if (key) return proceed();
    const pool = { gear, food };
    if (Object.hasOwn(pool, Game.forcedEvent)) return show(pool[Game.forcedEvent](), done);
    if (Math.random() >= cfg.chance) return done();
    show(Math.random() < cfg.gearChance ? gear() : food(), done);
  }

  return { afterReward, show };
})();
