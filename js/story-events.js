const StoryEvents = (() => {
  const c = Config.story;
  const entries = {
    compass: ['罗盘', '地牢角落里有一枚生锈的罗盘，指针一直在乱转。',
      ['带走', '带走', '罗盘挂在了你的腰上。指针抖了一下。'],
      ['丢掉', '丢掉', '罗盘滚进了黑暗里。你的脚步轻快了不少。'],
      ['拿去换东西', '换掉', '你用罗盘换来了一样东西。']],
    princess: ['公主', '被关押的公主向你求救："带我走……求你了。" 救她，就要把一半的血分给她。',
      ['救她', '救了', '你把一半的血分给了她。她把藏在裙子里的药水塞到你手里，紧紧抓住了你的衣角。'],
      ['不救', '不救', '她的哭声在身后越来越远。你感觉自己从来没有这么强壮过。']],
    abby: ['阿比', '一只受伤的小狗被怪物围着，冲你呜呜叫。它的项圈上写着：阿比。',
      ['救它', '救了', '阿比舔了舔你的手，跟在你脚边。'],
      ['不管', '不管', '呜咽声停了。你捡走了它身边的东西。'],
      ['吃掉它', '吃掉', '……味道不错。伤口都长好了。']],
    photo: ['照片', '门前的泥里半埋着一张旧照片。一个声音在你耳边低语："忘掉过去，才能出去。"',
      ['捡起来看', '看了', '照片上是一个小火柴人和他的爸爸妈妈，笑得很开心。他们都没有绑头巾。……那个孩子，是你。'],
      ['烧掉它', '烧了', '火苗吞掉了三张笑脸。你什么都没想起来，手里的剑却烫得发亮。'],
      ['交给公主', '交给公主', '她看了一眼，把照片撕成了两半。']]
  };

  // 只在事件完成后进入换物或下一步，避免与模态弹窗争用鼠标。
  function show(key, done, forced = false) {
    if(key==='lake') return Lake.show(done);
    if (!forced && Game.story[key]) return done();
    Save.step('story',{key});
    if(key==='princess' && typeof Game.story.fake!=='boolean') return Lake.twins(done);
    const [title, description, ...choices] = entries[key];
    const rewards = [];
    if (key === 'photo' && Game.story.princess !== '救了') choices.pop();
    const room = Config.challenge.hpCap - Game.maxHp - Game.story.princessMax;
    // 上限已满时仍可回血，按钮不承诺无法获得的心。
    const increase = amount => room ? '血量上限 +' + Math.min(room,amount) + '，' : '血量上限已满，';
    const benefits = {
      compass: ['罗盘会为你指路', '每关时间 +' + c.lightSeconds + ' 秒', '随机高级道具'],
      princess: ['高级药水 · 分一半血给公主', increase(c.refuseHp) + '回 ' + c.refuseHp + ' 血'],
      abby: ['阿比会保护你 · 代价：' + c.rescueCost + ' 血', '随机普通道具', increase(c.eatHp) + '回满血'],
      photo: ['本局暴击率 +' + Math.round(c.photoCrit*100) + '%', Game.reward(Config.items.advanced.sword).name,
        '公主' + increase(c.photoHp) + '回满血，随机高级道具']
    };
    const options = choices.map(([label, state, text], i) => {
      const disabled = !i && ((key === 'princess' && Game.hp < c.rescueMin) ||
        (key === 'abby' && Game.hp <= c.rescueCost));
      return {
        hint: Events.hint(benefits[key][i], c.changes[key][i]),
        label: disabled ? '血量不足' : label, disabled,
        // 照片演出完成后再结算记忆和理智。
        async effect(canvas) {
          const story = Game.story;
          let detail;
          if (key === 'compass') {
            if (!i) detail = '获得：罗盘会为你指路';
            if (i === 1) Game.bonus += c.lightSeconds;
            if (i === 2) rewards.push(Items.advanced());
          }
          if (key === 'princess') {
            if (!i) {
              Princess.rescue();
              detail = '分给公主 ' + Game.story.princessHp + ' 颗心（上限 ' + Game.story.princessMax + '）';
              rewards.push(Config.items.advanced.healPlus);
            } else {
              const hp = Game.hp;
              Game.upgrade({ stat: 'maxHp', amount: c.refuseHp });
              Game.hp = Math.min(Game.maxHp, hp + c.refuseHp);
            }
          }
          if (key === 'abby') {
            if (!i) {
              Game.hp -= c.rescueCost;
              detail = '获得：阿比会替你挡下每关第一次攻击';
            } else if (i === 1) rewards.push(Items.draw());
            else {
              Game.upgrade({ stat: 'maxHp', amount: c.eatHp });
              Game.hp = Game.maxHp;
              StoryArt.icon(canvas, 'bone');
            }
          }
          if (key === 'photo') {
            if(!i) Sound.cue('照片');
            else Sound.fx(i===1?'烧照片':'撕照片');
            if (!i) {
              await Photo.view();
              StoryArt.shiver = performance.now();
              Game.baseCrit += c.photoCrit;
            } else if (i === 1) {
              await Photo.burn(canvas);
              Game.upgrade(Config.items.advanced.sword);
            } else {
              // 额外的粉心单独记账，换头盔时不从勇士身上扣除。
              const gain = Math.min(c.photoHp, room);
              story.pinkBonus += gain;
              story.healthCeiling = Math.min(Config.challenge.hpCap, story.healthCeiling + gain);
              story.princessMax += gain;
              story.princessHp = story.princessMax;
              detail = '公主血量上限 ' + (gain ? '+' + gain : '已满') + '，回满血';
              rewards.push(Items.advanced());
            }
          }
          Game.story[key] = state;
          return { text, detail, rewards, shared: key === 'princess' && !i, delta: Story.change(c.changes[key][i]) };
        }
      };
    });
    Events.show({ title, description, options, resultMs: c.resultMs,
      draw: canvas => StoryArt.icon(canvas, key) }, () => Save.collect(rewards.map(x=>x.id),done));
  }
  return { show };
})();
