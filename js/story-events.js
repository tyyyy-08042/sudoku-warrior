const StoryEvents = (() => {
  const c = Config.story;
  const entries = {
    compass: ['罗盘', '地牢角落里有一枚生锈的罗盘，指针一直在乱转。',
      ['带走', '带走', '罗盘挂在了你的腰上。指针抖了一下。'],
      ['丢掉', '丢掉', '罗盘滚进了黑暗里。'],
      ['拿去换东西', '换掉', '你用罗盘换来了一样东西。']],
    princess: ['公主', '被关押的公主向你求救："带我走……求你了。" 救她，就要把一半的血分给她。',
      ['救她', '救了', '你把一半的血分给了她。她紧紧抓住了你的衣角。'],
      ['不救', '不救', '她的哭声在身后越来越远。']],
    abby: ['阿比', '一只受伤的小狗被怪物围着，冲你呜呜叫。它的项圈上写着：阿比。',
      ['救它', '救了', '阿比舔了舔你的手，跟在你脚边。'],
      ['不管', '不管', '呜咽声停了。'],
      ['吃掉它', '吃掉', '……味道不错。']],
    photo: ['照片', '门前的泥里半埋着一张旧照片。一个声音在你耳边低语："忘掉过去，才能出去。"',
      ['捡起来看', '看了', '照片上是一个小男孩和他的爸爸妈妈，笑得很开心。……那个小男孩，是你。'],
      ['烧掉它', '烧了', '火苗吞掉了三张笑脸。你什么都没想起来。'],
      ['交给公主', '交给公主', '她看了一眼，把照片撕成了两半。']]
  };

  // 只在事件完成后进入换物或下一步，避免与模态弹窗争用鼠标。
  function show(key, done) {
    if (Game.story[key]) return done();
    const [title, description, ...choices] = entries[key];
    const rewards = [];
    if (key === 'photo' && Game.story.princess !== '救了') choices.pop();
    const options = choices.map(([label, state, text], i) => {
      const disabled = !i && ((key === 'princess' && Game.hp < 2) ||
        (key === 'abby' && Game.hp <= c.rescueCost));
      return {
        label: disabled ? '血量不足' : label, disabled,
        // 照片演出完成后再结算记忆和理智。
        async effect(canvas) {
          if (key === 'compass' && i === 2) rewards.push(Items.draw());
          if (key === 'princess' && !i) Princess.rescue();
          if (key === 'abby') {
            if (!i) Game.hp -= c.rescueCost;
            if (i === 2) {
              Game.hp = Math.min(Game.maxHp, Game.hp + c.eatHeal);
              StoryArt.icon(canvas, 'bone');
            }
          }
          if (key === 'photo') {
            if (!i) {
              await Photo.view();
              StoryArt.shiver = performance.now();
            } else if (i === 1) await Photo.burn(canvas);
          }
          Game.story[key] = state;
          return { text, rewards, delta: Story.change(c.changes[key][i]) };
        }
      };
    });
    Events.show({ title, description, options, resultMs: c.resultMs,
      draw: canvas => StoryArt.icon(canvas, key) }, () => rewards.length ? Items.exchange(done, rewards[0]) : done());
  }
  return { show };
})();
