const Achievements = {
  key: 'sudoku-warrior-achievements',
  entries: [
  [
    "初出茅庐",
    "第一次打败 Boss"
  ],
  [
    "毫发无伤",
    "打败一个 Boss，整关没有掉血"
  ],
  [
    "暴击狂人",
    "在同一关里打出 5 次暴击"
  ],
  [
    "全副武装",
    "同时装备金盔、烈焰剑、铁盾"
  ],
  [
    "挑战者",
    "同一局里完成两次挑战"
  ],
  [
    "命运之六",
    "用幸运骰子掷出 6"
  ],
  [
    "黑吃黑",
    "抢劫商人并打赢"
  ],
  [
    "读完日记",
    "读完 5 页日记"
  ],
  [
    "一毛不拔",
    "通关时没有在商店买过任何东西"
  ],
  [
    "速通勇士",
    "30 分钟内通关"
  ],
  [
    "拯救公主",
    "达成结局\"回家\""
  ],
  [
    "轮回",
    "十个结局全部解锁"
  ],
  ["第五个人","在四张不同的面孔下认出狼，再回到营火旁"],
  ["第一个勇士","献出最后一枝白花"]
],
  queue: [],
  // 图标与条件按剧情表的顺序一一对应。
  icons: [
    'M7 10L17 18L25 6L33 18L43 9L38 34L13 35Z M14 40L37 39 M25 22V29',
    'M5 8Q25 14 43 7Q43 34 25 44Q6 36 5 8Z M24 21C17 11 8 22 24 32C40 21 32 12 24 21Z',
    'M28 3L8 28L22 26L18 46L40 17L25 20Z M9 4L15 12 M35 34L41 42',
    'M6 28Q6 6 26 9Q42 8 43 29L38 41L28 43V30L36 25H13L22 30V43L10 40Z M22 19L20 5H30L28 19',
    'M5 42L22 13L41 43Z M18 22L24 26L29 24 M22 15V3L37 7L23 10 M2 32L9 23L12 28',
    'M6 8L39 4L44 39L10 43Z M16 14V16 M18 23V25 M19 32V34 M30 12V14 M32 21V23 M33 30V32',
    'M4 31Q13 6 25 4Q38 10 45 32L25 44Z M12 29Q25 5 38 29L25 38Z M6 7L42 43',
    'M4 8Q15 6 24 13Q36 6 45 8V38Q34 36 24 42Q14 37 4 38Z M24 14V41 M9 16L18 19 M9 23L18 26 M30 18L40 15',
    'M5 25C4 0 44 0 44 25C44 50 4 50 5 25Z M18 18H31V31H18Z M7 42L42 6',
    'M23 11C46 9 47 43 24 44C1 44 1 11 23 11Z M24 11V5 M18 4H30 M38 15L42 10 M24 18V28L34 24',
    'M14 14L11 4L20 9L25 2L30 9L39 4L36 14Q41 23 32 29L44 44H6L18 29Q9 23 14 14Z',
    'M8 21C9 4 36 1 41 19L44 10 M41 19L32 15 M41 28C34 49 9 45 6 27L3 37 M6 27L15 31 M21 20L28 25L21 29Z',
    'M6 11L18 20L30 20L42 11L38 32L24 44L10 32ZM14 25L20 29M34 25L28 29',
    'M24 44Q20 29 26 21M23 36L10 28L22 30M24 20C-5 30 10 3 19 12C20 -3 36 3 30 13C47 7 41 30 24 20Z'
  ],
  demon: 'M11 17Q2 14 5 2Q12 13 20 10L29 10Q38 12 44 2Q47 14 38 18L33 29L45 44L25 38L5 44L16 29Z',

  // 老存档已读完日记时也能补记。
  init() {
    this.saved = new Set();
    try {
      const names = JSON.parse(Config.storage.getItem(this.key));
      if (Array.isArray(names)) this.saved = new Set(names.filter(n=>this.entries.some(e=>e[0]===n)));
    } catch {}
    if(Endings.count()<Endings.ids.length) this.saved.delete('轮回');
    document.getElementById('badges').onclick = ()=>this.show();
    if (!location.search && Diary.complete) this.unlock('读完日记');
  },

  // 新局丢弃挑战与购物计数，保留跨局存档。
  reset() {
    this.challenges = 0;
    this.bought = false;
    if (!Game.debugRun && Diary.complete) this.unlock('读完日记');
  },

  // 写入先于通知，连续满足同一条件时也只入队一次。
  unlock(name) {
    if (Game.debugRun || this.saved.has(name)) return;
    this.saved.add(name);
    Sound.fx('成就');
    try { Config.storage.setItem(this.key,JSON.stringify([...this.saved])); } catch {}
    if (this.queue.push(name) === 1) this.toast();
  },

  // 顶部通知不接收鼠标和键盘输入。
  toast() {
    const el = document.createElement('div');
    el.className = 'award';
    el.textContent = '成就解锁：'+this.queue[0];
    document.body.append(el);
    // 日记和装备事件在浏览器顶层显示，通知也要能越过它们的遮罩。
    if (el.showPopover) {
      el.popover = 'manual';
      el.showPopover();
    }
    el.animate({translate:['-50% -120%','-50% 0','-50% 0','-50% -120%'],offset:[0,.1,.9,1]},
      Config.endings.toastMs).onfinish = ()=>{
      el.remove();
      this.queue.shift();
      if (this.queue.length) this.toast();
    };
  },

  // 装备来自事件或商店时均检查实际穿戴状态。
  equipped() {
    if (Gear.slots.every(k=>Gear.full(k))) this.unlock('全副武装');
  },

  // 计数跟随本关题目重置。
  critical() {
    const spec = Game.spec;
    spec.crits = (spec.crits || 0)+1;
    if (spec.crits===Config.endings.crits) this.unlock('暴击狂人');
  },

  // 挑战和商人借用 Boss 战斗框架，成就单独判定。
  win() {
    if (Game.debugRun || Magic.skipped) return;
    const s = Game.spec;
    if (s.witch) return;
    if (s.robbery) return this.unlock('黑吃黑');
    if (s.rule) {
      if (++this.challenges===Config.endings.challenges) this.unlock('挑战者');
      return;
    }
    if (!s.boss) return;
    this.unlock('初出茅庐');
    if (!s.hurt) this.unlock('毫发无伤');
    if (!s.final) return;
    if (!this.bought) this.unlock('一毛不拔');
    if (Game.elapsed<=Config.endings.fastSeconds) this.unlock('速通勇士');
    if (Endings.current.id) this.ending();
  },

  ending() {
    if (Game.debugRun || Magic.skipped) return;
    if (Endings.current.id==='first') this.unlock('第一个勇士');
    if (Endings.current.id==='home') this.unlock('拯救公主');
    if (Endings.count()===Endings.ids.length) this.unlock('轮回');
  },

  // 预览标志仅改变列表绘制。
  show() {
    const list = Endings.archive('成就','medals');
    const all = new URLSearchParams(location.search).get('achievement')==='all';
    this.entries.forEach(([name,condition],i)=>{
      const el = document.createElement('article');
      const lit = all || this.saved.has(name);
      if(!lit && ['第五个人','第一个勇士'].includes(name))return;
      const demon = !lit && name==='拯救公主' && Endings.saved.guide;
      el.className = lit ? '' : 'locked';
      el.innerHTML = '<svg viewBox="0 0 48 48"><path fill="'+(i===10?'currentColor':'none')+
        '" d="'+(demon?this.demon:this.icons[i])+'"/></svg><b>'+name+'</b><small>'+(!lit && name==='拯救公主'?'？？？':condition)+'</small>';
      list.append(el);
    });
  }
};
