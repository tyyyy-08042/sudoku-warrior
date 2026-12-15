const RandomEvents = (() => {
  const c = Config.randomEvents;
  const inscriptions = ['别相信光。','她不是她。','数字不会骗人。','你已经来过这里了。','记住你的名字。'];
  // 每个选项先写按钮文字，再列出可能的结果。
  const entries = {
    fallen: ['倒下的勇士', '一个火柴人倒在路边。他的头巾……和你的一模一样。',
      ['搜他的口袋', '你拿走了他的东西。他的眼睛一直睁着。'],
      ['为他合上眼睛', '你轻轻合上了他的眼睛。好像有什么东西松了一口气。']],
    mirror: ['裂开的镜子', '一面裂开的镜子。镜子里的你，好像在笑。',
      ['盯着看', '有一瞬间，镜子里是一张人的脸。'],
      ['打碎它', '碎片划破了你的手。你握剑的手更稳了。']],
    well: ['低语的井', '一口很深的井。井底有人在叫一个名字……那是你的名字吗？',
      ['往下喊回去', '井底的人叫出了你的名字。你几乎想起来了。', '井底传来一阵笑声。笑声越来越近。'],
      ['走开', '你没有回头。脚边有一个别人落下的沙漏。']],
    merchant: ['看不清脸的商人', '"什么都能换。"他的脸上什么都没有。',
      ['用血换（血量上限 −' + c.healthCost + '）', '他收下了你的一部分。'],
      ['用理智换（理智 −' + c.sanityCost + '）', '他收下了一些你不该忘记的东西。'],
      ['不交易', '他朝你鞠了一躬，消失了。地上留着一颗药丸。']],
    wall: ['墙上的刻字', '墙上刻着一行字："（随机一句刻字）"',
      ['读一读', '你把这句话记在了心里。']],
    musicbox: ['旧八音盒', '一个旧八音盒。上了发条，它就会响。',
      ['上发条听完', '是一首摇篮曲。你好像听过。'],
      ['拆掉它', '摇篮曲停了。你手里只剩下一堆齿轮。']],
    imp: ['哭泣的小怪物', '一只很小的怪物缩在角落里哭。它头上……也绑着一条头巾。',
      ['放过它', '它擦了擦眼泪，往你手里塞了一颗糖，跑远了。'],
      ['杀掉它', '它没有反抗。你的剑更锋利了。']],
    gambler: ['骷髅赌徒', '一具骷髅摇着骰子："赌一把？"',
      ['赌一个道具', '骷髅咔咔地笑了，推给你两样东西。', '骷髅把你的东西收进了肋骨里。'],
      ['不赌', '骷髅耸了耸肩，扔给你一根骨头。里面装着沙子。']],
    campfire: ['快灭的篝火', '一堆快灭的篝火。火边很暖和。',
      ['坐下休息', '你睡了一小会儿。没有做梦。'],
      ['往火里添柴', '火光照亮了墙上的一幅画：一座小房子。']],
    diary: ['日记残页', '一页被撕下来的日记。字迹……很像你的。',
      ['读一读']],
  };

  // 等概率选择一个元素。
  const one = list => list[Math.floor(Math.random() * list.length)];

  // 交易按钮与事件池使用相同的条件。
  function disabled(id, index) {
    if (id === 'gambler') return index === 0 && !Game.slots.some(Boolean);
    if (id !== 'merchant') return false;
    return (index === 0 && Game.maxHp <= c.minHp) ||
      (index === 1 && Game.story.sanity < c.sanityCost);
  }

  // 先剔除已完成和无法参与的事件，再按剩余总权重抽一次。
  function eligible(id) {
    if (id === 'diary') return Diary.available;
    if (Game.story.seen.includes(id)) return false;
    if (id === 'merchant') return !disabled(id,0) || !disabled(id,1);
    return !disabled(id,0);
  }

  // 指定事件绕过概率和本局次数限制，日记仍以五页为限。
  function pick() {
    const forced = Game.forcedEvent;
    if (Object.hasOwn(c.weights, forced)) {
      return forced === 'diary' && !Diary.available ? null : forced;
    }
    if (Math.random() >= c.chance) return null;
    const ids = Object.keys(c.weights).filter(eligible);
    let roll = Math.random() * ids.reduce((sum,id) => sum + c.weights[id], 0);
    return ids.find(id => (roll -= c.weights[id]) < 0);
  }

  // 上限损失独立于头盔，换装和分血后仍保留。
  function trade(index, rewards, result) {
    const advanced = Object.values(Config.items.advanced);
    if (index === 0) {
      // 即使头盔与强化之和超过八点，交易也只收一点；后续强化仍能补回。
      Game.story.healthCost += c.healthCost;
      Game.story.healthCeiling -= c.healthCost;
      Gear.updateHealth();
      rewards.push(Items.advanced());
    } else if (index === 1) {
      result.boost = Game.reward(one(advanced.filter(item => item.stat)));
      Game.upgrade(result.boost);
      return -c.sanityCost;
    } else heal();
    return 0;
  }

  // 小礼物和糖只恢复勇士的血。
  function heal() {
    Game.hp = Math.min(Game.maxHp, Game.hp + Config.events.smallHeal);
  }

  // 预告和结果共用下一关效果的说明。
  function benefit(id, i) {
    const next = '下一关时间 +' + Config.events.nextSeconds + ' 秒';
    const cost = '下一关时间 −' + c.penalty + ' 秒';
    const small = '回 ' + Config.events.smallHeal + ' 血';
    return {
      fallen: ['随机普通道具', '下一关开局护盾 +' + c.shield + ' 层'],
      mirror: ['下一关首次有效命中必定暴击', '本局暴击率 +' + Math.round(c.crit*100) + '%'],
      well: ['也许会想起什么，也许不会', next],
      merchant: ['随机高级道具', '随机永久强化', small],
      wall: ['下一关时间 +' + c.wallSeconds + ' 秒'],
      musicbox: [cost, Config.items.types.time.name],
      imp: [small, Game.reward(Config.items.advanced.sword).name],
      gambler: ['一半机会换回 ' + c.prizes + ' 个，否则全输', next],
      campfire: ['回 ' + c.heal + ' 血', cost],
      diary: ['读到一页日记']
    }[id][i];
  }

  // 一次性结算选择。演出期间通用弹窗锁住其他按钮。
  async function resolve(id, index, results, canvas, rewards) {
    let delta = c.sanity[id]?.[index] || 0;
    const result = { rewards };
    let text = results[0];
    const first = index === 0;
    switch (id) {
      case 'fallen':
        if (first) rewards.push(Items.draw());
        else {
          Game.story.nextShield += c.shield;
          result.detail = benefit(id,index);
        }
        break;
      case 'mirror':
        if (first) {
          Game.story.nextCrit = true;
          result.detail = benefit(id,index);
          EventArt.animate(canvas,id,c.faceMs);
        }
        else Game.baseCrit += c.crit;
        break;
      case 'well':
        if (!first) {
          delta = 0;
          Game.story.penalty += Config.events.nextSeconds;
        }
        else if (Math.random() >= c.winChance) {
          text = results[1];
          delta = c.sanity.well[1];
        }
        break;
      case 'merchant':
        delta = trade(index, rewards, result);
        break;
      case 'wall':
        Game.story.penalty += c.wallSeconds;
        break;
      case 'musicbox':
        if (first) {
          Game.story.penalty -= c.penalty;
          EventArt.animate(canvas,id,c.musicMs);
        } else rewards.push(Config.items.types.time);
        break;
      case 'imp':
        if (first) heal();
        else Game.upgrade(Config.items.advanced.sword);
        break;
      case 'gambler':
        if (first) {
          const slots = Game.slots.flatMap((item,i) => item ? [i] : []);
          const slot = one(slots);
          const items = { ...Config.items.types, ...Config.items.advanced };
          result.lost = items[Game.slots[slot]].name;
          Game.slots[slot] = null;
          Items.refresh();
          const won = Math.random() < c.winChance;
          await EventArt.animate(canvas,id,c.diceMs,won);
          if (won) {
            for (let i=0; i<c.prizes; i++) rewards.push(Items.draw());
          } else text = results[1];
        } else Game.story.penalty += Config.events.nextSeconds;
        break;
      case 'campfire':
        if (first) Game.hp = Math.min(Game.maxHp, Game.hp + c.heal);
        else Game.story.penalty -= c.penalty;
        break;
      case 'diary':
        text = Diary.read(canvas);
        break;
    }
    return { text, delta: delta ? Story.change(delta) : 0, ...result };
  }

  // 先展示结果，关闭模态框后逐件领取，取消只放弃当前道具。
  function show(id, done) {
    const [title, template, ...choices] = entries[id];
    if (id !== 'diary' && !Game.story.seen.includes(id)) Game.story.seen.push(id);
    const description = id === 'wall' ? template.replace('（随机一句刻字）',one(inscriptions)) : template;
    const rewards = [];
    const options = choices.map(([label,...results],i) => {
      const blocked = disabled(id,i);
      return {
        label: blocked && id === 'merchant' && !i ? '血量不够' : label,
        hint: Events.hint(benefit(id,i), id === 'well' ? 0 : c.sanity[id]?.[i]),
        disabled: blocked,
        effect: canvas => resolve(id,i,results,canvas,rewards)
      };
    });
    // 每次回调只处理队首一件。
    function collect() {
      if (rewards.length) Items.exchange(collect, rewards.shift());
      else done();
    }
    Events.show({ title, description, options, draw: canvas => EventArt.draw(canvas,id),
      resultMs: id === 'diary' ? c.pageMs : Config.story.resultMs }, collect);
  }
  return { pick, show };
})();
