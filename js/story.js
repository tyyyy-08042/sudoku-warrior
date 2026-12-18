const Story = (() => {
  const c = Config.story;
  const chapters = [
    ['第一章 · 地牢', '墙上刻满了数字。有些是新的，有些已经发黑。'],
    ['第二章 · 荒原', '路边倒着很多火柴人。他们的头巾……和你的一模一样。'],
    ['第三章 · 大门前', '远处有一扇门，门缝里透出光。门后有人在叫你。']
  ];
  // 未遇到的选择为空，公主被抓后仍保留分走的上限。
  function fresh() {
    return { robbed: false, sanity: c.initial, compass: null, princess: null, princessHp: 0,
      princessMax: 0, nextPrincess: false, abby: null, photo: null, diaryPages: 0,
      seen: [], lines: {}, penalty: 0, nextShield: 0, nextCrit: false, pinkBonus: 0, healthCost: 0, healthCeiling: Config.challenge.hpCap };
  }

  // 只在首局读参数，先穿戴装备再分血。
  function debug(params) {
    const value = params.get('sanity');
    if (value && Number.isInteger(+value)) change(+value - c.initial);
    const flags = (params.get('story') || '').split(',');
    if (flags.includes('princess')) { Princess.rescue(); Game.story.fake=flags.includes('fake'); }
    if (flags.includes('abby')) Game.story.abby = '救了';
    if (flags.includes('photo')) {
      Game.story.photo = '看了';
      Game.baseCrit += c.photoCrit;
    }
    if (flags.includes('compass')) Game.story.compass = '带走';
  }

  // 将纸张和刻度同步到当前章节与理智。
  function paint(old = Game.story.sanity) {
    const n = Game.story.sanity;
    document.body.dataset.chapter = Config.chapter(Game.level);
    document.body.dataset.light = n <= c.dark ? 'dark' : n <= c.gray ? 'gray' : n >= c.bright ? 'bright' : '';
    const row = document.getElementById('sanity');
    Tips.set(row,'理智','影响画面和结局',n+' / '+c.max);
    row.textContent = '理智';
    for (let i = 0; i < c.max; i++) {
      const mark = document.createElement('i');
      if (i < n) mark.className = 'filled';
      row.append(mark);
      if ((i < n) !== (i < old)) mark.animate({ opacity: [1,0,1,0,1] }, Config.flashMs);
    }
  }

  // 结果行反馈实际变化，达到上下限时不再溢出。
  function change(delta) {
    const old = Game.story.sanity;
    Game.story.sanity = Math.min(c.max, Math.max(c.min, old + delta));
    paint(old);
    return Game.story.sanity - old;
  }

  // 临时全屏幕布只接收一次点击，照片保留完整展示时间。
  function screen(ms, build, skip = true, parent = document.body) {
    return new Promise(resolve => {
      const panel = document.createElement('div');
      panel.className = 'story-screen';
      build(panel);
      parent.append(panel);
      const timer = setTimeout(end, ms);
      // 清除旧计时，防止快速跳过时多开一关。
      function end() {
        clearTimeout(timer);
        panel.remove();
        resolve();
      }
      if (skip) panel.onclick = end;
    });
  }

  // 直达关卡略过片头，正常过章仍播放章节卡。
  async function before(level, rule, begin) {
    const status = Game.status;
    if (rule || (status === 'start' && level)) return begin();
    const retry = status !== 'start' && status !== 'won';
    if (!level || (level - Config.firstLevel) % Config.chapterSize === 0) {
      document.activeElement?.blur();
      Game.status = 'story';
      if (!level) {
        Game.story = fresh();
        const lines = retry ? ['又一个勇士醒来了。'] :
          ['你在一间漆黑的地牢里醒来。手里只有一把剑。', '墙上刻着一行字：解开它们，就能出去。'];
        if (Witch.hasGift()) lines.push('你的口袋里有东西。你不记得是谁放的。');
        await screen(retry ? c.cardMs : c.openingMs, panel => {
          for (const line of lines) panel.append(Object.assign(document.createElement('p'), { textContent: line }));
        });
      }
      const index = Config.chapter(level || Config.firstLevel) - 1;
      await screen(c.cardMs, panel => {
        panel.innerHTML = '<canvas width="800" height="340"></canvas><h1></h1><p></p>';
        StoryArt.chapter(panel.firstChild, index);
        panel.children[1].textContent = chapters[index][0];
        panel.lastChild.textContent = chapters[index][1];
      });
      Game.status = status;
    }
    begin();
  }

  // 重新进入战斗时重设演出时钟。
  function enter() {
    Princess.reset();
    StoryArt.lost = null;
    StoryArt.started = performance.now();
    Princess.prepareSpeech();
    paint();
  }

  // 保留最后一帧的角色外观，控制台状态清空。
  function resetAfterLoss() {
    StoryArt.lost = Game.story;
    Game.story = fresh();
  }
  return { fresh, debug, paint, change, screen, before, enter, resetAfterLoss };
})();

// 一次指路持续到任意正确输入，燃烧或锁链只改变目标，不再扣次数。
const Guide = {
  // 每关独立计次。
  start() {
    this.uses = 0;
    this.clear();
  },

  // 清掉旧圈并重新计时。
  clear() {
    this.cell?.classList.remove('guided');
    this.cell = this.move = null;
    this.active = false;
    this.since = performance.now();
  },

  // 复用小怪筛选可解格的规则，只把位置交给棋盘。
  tick() {
    const c = Config.story;
    if (Game.story.compass !== '带走') return;
    if (!this.active && (this.uses >= c.guideUses || performance.now() - this.since < c.guideMs)) return;
    const targets = Mobs.active?.targets || [];
    const valid = this.move && Skills.open(this.move.i) && !Skills.locks.has(this.move.digit);
    if (valid && (!targets.length || targets.includes(this.move.i))) return;
    const moves = Mobs.candidates();
    const move = moves.find(m => targets.includes(m.i)) || (valid ? this.move : moves[0]);
    this.cell?.classList.remove('guided');
    this.move = move;
    this.cell = move && document.getElementById('board').children[move.i];
    if (!this.cell) return;
    if (!this.active) this.uses++;
    this.active = true;
    this.cell.classList.add('guided');
  }
};
