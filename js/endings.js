// 只读剧情快照，判定顺序与剧情表相同。
function endingName(story) {
  const c = Config.endings;
  if (story.first) return '第一个勇士';
  if (story.leftPrincess && story.fake) return '识破';
  const alive = !story.leftPrincess && story.princess==='救了';
  if (alive && story.compass==='带走' && story.abby==='救了' && story.photo==='看了' &&
      story.sanity>=c.home && !story.robbed) return story.fake?'替身':'回家';
  if(alive && story.fake && story.mirror && story.asked && ['old','silver'].includes(story.lake)) return '识破';
  if (alive && story.sanity<=c.rampage) return '失控';
  if (alive) return story.fake?'引路人':'又一扇门';
  if(story.sanity<c.rampage) return '新的魔王';
  if (story.sanity>=c.keeper) return '守门人';
  return '地狱之门';
}

const Endings = {
  key: 'sudoku-warrior-endings',
  ids: ['home','rampage','guide','keeper','hell','double','seen','door','king','first'],
  titles: ['回家','失控','引路人','守门人','地狱之门','替身','识破','又一扇门','新的魔王','第一个勇士'],
  lines: [
  [
    "面具下面，是一个绑着头巾的火柴人。",
    "他说：'……轮到你了。'",
    "门开了。"
  ],
  [
    "罗盘的指针第一次停了下来。它指的，不是那扇门。",
    "阿比叫了两声，朝黑暗里跑去。",
    "你牵起公主的手。那里有一扇很小的门。",
    "有风。有草的味道。",
    "风吹走了你的头巾。你没有回头。",
    "欢迎回家。",
    ""
  ],
  [
    "公主拉了拉你：'怎么不走了？'",
    "你听不见她在说什么。你只觉得很饿。",
    "",
    "嗝。"
  ],
  [
    "公主松开了你的手，先走了进去。",
    "她回过头，笑了。",
    "'谢谢你带我回家。'",
    "门关上了。这一边，只剩下你。"
  ],
  [
    "你想起了自己的名字。",
    "可是，已经没有人会叫它了。",
    "你捡起地上的面具。大小刚刚好。",
    "下一个勇士，什么时候来呢？"
  ],
  [
    "光很暖和。你走了进去。",
    "光散了。门后是地狱。",
    "身后传来锁门的声音。",
    "又一个勇士醒来了。"
  ],
  [],
  ['大门打开。勇士没有往前走。','你不是她。','他把公主推进门里，门关上。','门里传来不像人的笑声，慢慢变远。','勇士摘下头巾，独自走向另一条路。'],
  ['两人一起走进大门。','门后是另一间地牢，墙上刻着一行字：“解开它们，就能出去。”','公主握紧了他的手。','这次，我们一起。'],
  ['勇士捡起面具，没有走向大门，而是戴上它，坐上魔王的位子。','终于……轮到我了。',''],
  ['该换人了。','他走下船，推开大门。门里透出的不是光，而是第一章那间地牢。','他回头笑了一下，走进去，门关上。','勇士站在船上，黑水很平静。他把两枚铜币压在自己眼睛上。','又一个。']
],
  saved: {},

  // 只读已知分支，重看时还原装备等级。
  init() {
    this.lines[6]=[...this.lines[1].slice(0,6),'门关上。勇士还是黑白的，站在门外。',''];
    try {
      const saved = JSON.parse(Config.storage.getItem(this.key));
      for (const id of this.ids) if (saved?.[id]?.story && saved[id].gear) this.saved[id]=saved[id];
    } catch {}
    document.getElementById('collection').onclick = ()=>this.collection();
    document.addEventListener('keydown',event=>{
      if (!this.active || ![' ','Enter'].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) this.advance();
    });
  },

  // 数量只包含正式收集的结局。
  count() { return Object.keys(this.saved).length; },

  // 最后一击锁定同行者与穿戴情况，首看标志在写档前取得。
  capture(forced, afterFerry=false) {
    const {princess,compass,abby,photo,sanity,robbed} = Game.story;
    const {hand,foot,eye,shadow}=Game.story;
    const {fake,asked,lake,mirror}=Game.story;
    const story = {leftPrincess:Game.story.leftPrincess,first:Game.story.ferry?.first,fake,asked,lake,mirror,princess,compass,abby,photo,sanity,robbed,hand,foot,eye,shadow};
    // 摆渡人在所有设备上都出现（手机也要能在门前花掉金币）。
    const pending = !forced && !afterFerry && !Game.debugRun;
    const id = pending ? null : forced || this.ids[this.titles.indexOf(endingName(story))];
    const gear = Object.fromEntries(Gear.slots.map(k=>[k,Config.gear[k].indexOf(Game.gear[k])]));
    this.current = {id,story,gear,who:Game.story.ferry?.who};
    if (pending) { this.seen=false; return; }
    this.seen = !!this.saved[id];
    if (Game.debugRun || forced) return;
    this.saved[id] = this.current;
    Classic.unlock();
    try { Config.storage.setItem(this.key,JSON.stringify(this.saved)); } catch {}
  },

  // 直达预览不生成战斗，不计纪录。默认带上分镜要求的角色。
  preview() {
    const params = new URLSearchParams(location.search), id = params.get('ending');
    if (!this.ids.includes(id)) return false;
    Game.debugRun = true;
    Game.status = 'cleared';
    Game.level = Config.lastLevel;
    Game.elapsed = 0;
    Game.hp = Config.maxHp;
    Game.resetBoosts();
    Shop.reset(params);
    Gear.reset(params);
    if (!params.has('story')) params.set('story',id==='double'?'princess,abby,photo,compass,fake':id==='home'?'princess,abby,photo,compass':
      id==='seen'?'princess,fake':id==='door'?'princess':
      ['guide','rampage'].includes(id)?'princess':'');
    Story.debug(params);
    this.capture(id);
    return true;
  },

  // 播放和重看共用一个舞台。关闭重看后返回收集册。
  play(replay, afterFerry=false) {
    const snap = replay || this.current;
    this.replay = !!replay;
    this.active = true;
    document.activeElement?.blur();
    document.querySelector('main').inert = true;
    const el = this.panel = document.createElement('section');
    el.id = 'cinema';
    el.innerHTML = '<canvas width="1600" height="900"></canvas><p></p>';
    this.canvas = el.firstChild;
    this.caption = el.lastChild;
    document.body.append(el);
    el.animate({opacity:[0,1]},Config.endings.fadeMs);
    if (this.replay || this.seen) {
      const skip = document.createElement('button');
      skip.textContent = '跳过';
      skip.onclick = e=>{ e.stopPropagation(); this.finish(); };
      el.append(skip);
    }
    el.onclick = ()=>this.advance();
    const branches = snap.id ? [0,this.ids.indexOf(snap.id)+1] : [0];
    this.shots = branches.flatMap(branch=>
      this.lines[branch].map((line,index)=>({branch,index,line,snap})));
    if (!snap.id) this.shots.length=2;
    if (afterFerry) this.shots.splice(0,2);
    if (snap.id==='first') {
      this.shots=this.shots.filter(x=>x.branch===10);
      this.shots.unshift({branch:10,index:-1,line:'谢谢你。我是第一个。',snap});
      this.shots.at(-1).black=true;
    } else if (snap.id && snap.story.leftPrincess) {
      const fake=snap.story.fake;
      const start={branch:11,index:0,snap,line:fake?'……你怎么知道的？':''};
      this.shots.splice(afterFerry?0:2,0,start);
      if (!fake) this.shots.push({black:true,line:'岸边，有人一直在等你。'});
    }
    const flower=Ferry.tributes.findIndex(([who])=>who===snap.who);
    if (snap.id && flower>=0) this.shots.push({branch:12,index:flower,snap,line:Ferry.tributes[flower][2]});
    this.next();
  },

  // 每一幕独立计时，静默镜头按自己的时长推进。
  next() {
    cancelAnimationFrame(this.frame);
    this.shot = this.shots.shift();
    if (!this.shot) return this.finish();
    // 彩色三幕使用平涂的纸条字幕。
    const {branch,index} = this.shot;
    this.caption.classList.toggle('meadow',[1,6].includes(branch) && index>=3 && index<=5);
    this.start = performance.now();
    this.typed = this.start + (this.shot.black || branch===12 ? 0 : this.shot.line.length*Config.endings.typeMs) + (index===-1?Config.endings.motionMs:0);
    this.panel.classList.toggle('black',!!this.shot.black);
    this.paint(this.start);
  },

  // 文字与画面的动作独立，补全文字不会跳过动作。
  paint(now) {
    const age = Math.max(0,now-this.start), c = Config.endings;
    const {line,branch} = this.shot;
    if (line ? now>=this.typed+((this.shot.black || branch===12)?c.silentMs:c.waitMs) : age>=(branch!==2?c.silentMs:Config.pull.eatMs)) return this.next();
    this.caption.textContent = now>=this.typed ? line : line.slice(0,Math.max(0,line.length-Math.ceil((this.typed-now)/c.typeMs)));
    if (!this.shot.black) EndingArt.draw(this.canvas,this.shot,age);
    this.frame = requestAnimationFrame(t=>this.paint(t));
  },

  // 同一次按键只完成一件事。
  advance() {
    if (performance.now() < this.typed) {
      this.typed = performance.now();
      this.caption.textContent = this.shot.line;
    } else this.next();
  },

  // 结算与回放的返回路径分开，回放不触碰本局数据。
  finish() {
    cancelAnimationFrame(this.frame);
    this.active = false;
    this.panel.remove();
    if (!this.replay && !this.current.id) return Ferry.open();
    if (this.replay) {
      document.querySelector('main').inert = false;
      return this.collection();
    }
    const el = document.createElement('section');
    el.id = 'settlement';
    const time = UI.formatTime;
    const name = this.titles[this.ids.indexOf(this.current.id)];
    const gear = Object.values(Game.gear).filter(Boolean).map(g=>g.name);
    const relics = [...Game.relics].map(id=>Config.relics.types[id][0]);
    el.innerHTML = '<article><h2>结局 · '+name+'</h2><p>第 '+this.count()+' 个结局 / 共 '+this.ids.length+' 个</p>'+
      '<hr><p>'+Config.modes[Config.mode][0]+' · 本局总用时：'+time(Game.elapsed)+'　最快纪录：'+(Game.fastest===null?'--:--':time(Game.fastest))+
      (Game.newBest?'　<b>新纪录！</b>':'')+'</p><p>剩余血量：'+Game.hp+'　理智：'+Game.story.sanity+'　金币：'+Game.gold+
      '</p><p>装备：'+(gear.join('、')||'无')+'</p><p>遗物：'+(relics.join('、')||'无')+
      '</p><hr><button>再玩一次</button><button>回到封面</button></article>';
    document.body.append(el);
    const [again,cover] = el.querySelectorAll('button');
    BattleLog.attach(el.querySelector('article'));
    // 结算离开前保持背后的棋盘或封面不可聚焦。
    function close() {
      el.remove();
      document.querySelector('main').inert = false;
    }
    again.onclick = ()=>{ close(); UI.start(); };
    cover.onclick = ()=>{
      close();
      Game.status = 'start';
      Game.story = Story.fresh();
      Shop.reset();
      document.getElementById('play').hidden = true;
      document.getElementById('intro').hidden = false;
      document.getElementById('best').textContent = UI.bestText();
      delete document.body.dataset.chapter;
      delete document.body.dataset.light;
      Diary.init();
      Anim.cover();
    };
  },

  // 封面的两个册子共用关闭和焦点管理。
  archive(title,kind) {
    const el = document.createElement('dialog');
    el.className = 'archive';
    el.innerHTML = '<h2>'+title+'</h2><div class="'+kind+'"></div><button>关闭</button>';
    el.lastChild.onclick = ()=>el.close();
    el.onclose = ()=>el.remove();
    document.body.append(el);
    el.showModal();
    return el.querySelector('div');
  },

  // 缩略图从对应分镜绘制，不另存图片。
  collection() {
    const list = this.archive('结局收集','album');
    this.ids.forEach((id,i)=>{
      const name = this.titles[i], snap = this.saved[id];
      const b = document.createElement('button');
      list.append(b);
      if (!snap) {
        b.disabled = true;
        b.title='未解锁';
        b.setAttribute('aria-label','未解锁');
        b.innerHTML = '<strong>?</strong>';
        return;
      }
      b.innerHTML = '<canvas width="400" height="225"></canvas>'+name;
      EndingArt.draw(b.firstChild,{snap,branch:i+1,index:[5,1,1,3,1,5,2,3,1,3][i]},Config.endings.motionMs);
      b.onclick = ()=>{ list.closest('dialog').close(); this.play(snap); };
    });
    const given=Ferry.collected();
    const title=document.createElement('h2'), row=document.createElement('div');
    title.textContent='送别';
    row.className='album farewell';
    list.after(title,row);
    Ferry.tributes.forEach(([name],index)=>{
      const tile=document.createElement('figure');
      row.append(tile);
      if (!given.has(name)) { tile.textContent='？'; return; }
      tile.innerHTML='<canvas width="400" height="225"></canvas>'+name;
      EndingArt.draw(tile.firstChild,{branch:12,index,snap:{story:{},gear:{}}},0);
    });
  }
};
