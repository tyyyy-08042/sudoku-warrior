const ShopArt = {
  paths: {
    sickle:'M4 42L24 22M18 26Q40 30 40 6Q48 41 18 34Z M10 33L15 38',
    crosscut:'M7 4L14 8L40 37L37 41L8 14Z M41 5L34 9L8 38L11 42L40 14Z M7 30L19 42 M29 42L41 30',
    sheaf:'M10 43Q29 29 34 7 M27 20Q15 21 17 9Q27 10 27 20 M29 18Q30 4 39 4Q42 15 29 18 M22 28Q32 18 43 25Q37 35 22 28 M18 33Q5 30 6 19Q17 18 18 33',
    scales:'M24 6V41M14 42H34M5 13L43 10M11 13L4 29H18L11 13 M4 29Q11 40 18 29 M37 11L30 26H44L37 11 M30 26Q37 37 44 26',
    twins:'M29 24A12 12 0 1 1 5 24A12 12 0 1 1 29 24 M43 24A12 12 0 1 1 19 24A12 12 0 1 1 43 24 M13 7L17 3L21 7L17 12Z',
    album:'M6 6L40 4L42 42L7 44Z M13 6V42 M20 14L34 13L21 34 M3 14H9M3 33H9',
    whetstone:'M4 30L31 16L44 20L16 36Z M4 30V37L16 43L44 27V20 M16 36V43 M13 4L18 14 M5 14L13 18 M27 5L24 12',
    rhythm:'M8 42L18 5H30L41 42Z M11 33H37 M23 31L37 10 M29 16L36 21L32 26L25 21Z',
    sparkpin:'M27 3L9 27H22L19 45L40 18H26Z M5 6L10 12 M41 35L45 39',
    compass:'M43 24A19 19 0 1 1 5 24A19 19 0 1 1 43 24 M14 36L20 20L35 11L28 28Z M20 20L28 28',
    anchor:'M29 9A5 5 0 1 1 19 9A5 5 0 1 1 29 9 M24 14V43 M11 20H37 M5 28Q8 40 24 43Q41 39 43 28 M5 36V27L12 31 M36 31L43 27V36',
    border:'M15 13Q24 -4 33 13 M8 13H40 M13 13L10 36H38L35 13 M24 18Q12 34 24 36Q34 33 24 18 M17 42H32',
    coin:'M23 4C50 2 51 43 25 44C-2 46 -4 6 23 4Z M24 9C45 7 44 39 24 39C5 40 3 11 24 9Z M18 18L30 17L31 29L18 30Z',
    necklace:'M4 6Q24 35 44 6M16 20L31 20Q33 34 17 44Q23 33 16 20ZM18 25H30',
    piggy:'M8 22Q16 8 32 15L40 9L39 21L45 24L44 32L38 33L34 41H29L28 36H18L17 41H12L11 34Q3 31 8 22Q2 23 3 17 M17 18L26 17 M34 23V25 M22 4V11',
    pencil:'M5 40L8 29L33 4L43 14L17 39Z M8 29L17 39 M13 33L37 9 M29 32Q15 49 29 45Q39 43 29 32Z',
    mask:'M5 7Q22 14 43 6L41 26Q37 39 24 44Q7 36 6 25Z M11 14Q23 18 36 13 M12 24Q14 33 23 37',
    eraser:'M4 29L25 6L44 21L25 41H17Z M14 18L34 33 M29 42H45 M33 38H37',
    dice:'M6 7L40 5L43 40L8 43Z M15 15V17 M33 14V16 M24 23V25 M16 33V35 M34 32V34'
  },

  // 手绘图标共用线帽和纸色。
  icon(id) {
    return '<svg viewBox="0 0 48 48" class="'+id+'"><path d="'+this.paths[id]+'"/></svg>';
  },

  // 信息栏固定在关卡名称左侧。
  wallet() {
    const el = document.getElementById('gold');
    Tips.set(el,'金币','可在商店购买物品',Game.gold+' 枚');
    if (el.dataset.gold === String(Game.gold)) return;
    el.dataset.gold = Game.gold;
    el.innerHTML = this.icon('coin')+Game.gold;
  },

  // 从倒下的位置分散弹起，再向同一个钱包收拢。
  // 放弃时同步入账，后续步骤立即保存，动画结束时不再改动存档。
  cashOut(amount) {
    Game.gold+=amount;
    this.wallet();
    this.coins(amount,true);
  },

  async coins(amount,paid=false) {
    const from = document.getElementById('battle').getBoundingClientRect();
    const to = document.getElementById('gold').getBoundingClientRect();
    const dx = from.left+from.width*.76-to.x, dy = from.top+from.height*.64-to.y;
    const c = Config.shop;
    for (let i=0;i<c.coins;i++) {
      const el = document.createElement('b');
      el.className = 'coinFlight';
      el.innerHTML = this.icon('coin');
      Object.assign(el.style,{left:to.x+'px',top:to.y+'px'});
      document.body.append(el);
      const flight = el.animate([
        {translate:dx+'px '+dy+'px',scale:.6},
        {translate:(dx+i*24-50)+'px '+(dy-60-i*12)+'px',rotate:'210deg'},
        {translate:'0 0',rotate:'600deg'}
      ],{duration:c.coinMs,delay:i*c.coinMs/c.coins/2,fill:'both'});
      if (i !== c.coins-1) {
        flight.onfinish = ()=>el.remove();
      } else {
        await flight.finished;
        el.remove();
        if (!paid) {
          Game.gold += amount;
          Sound.fx('金币');
          Game.spec.coinsPaid=true;
          Save.step('won');
          this.wallet();
        }
        const note = document.createElement('b');
        note.textContent = '+'+amount;
        note.className = 'coinFlight';
        Object.assign(note.style,{left:(to.x-52)+'px',top:to.y+'px'});
        document.body.append(note);
        await note.animate({translate:['0 18px','0 -14px'],opacity:[1,1,0]},c.coinMs).finished;
        note.remove();
      }
    }
  },

  // 按钮独立绑定动作，避免点击穿透到下一层。
  button(parent,label,action,disabled=false) {
    const b = document.createElement('button');
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = action;
    parent.append(b);
    return b;
  },

  // 共用原有道具与装备画法。
  card(parent,g,own=false) {
    if (!g) return parent.append(document.createElement('i'));
    const b = this.button(parent,'',()=>own ? Shop.sell(g) : Shop.buy(g),g.sold || (own && Shop.free) || (Shop.limited && (own || Game.spec.suppliedBuy)));
    b.classList.add(g.kind);
    // 旧存档可能保存了旧版货架文案。
    if(g.kind==='relic' && Builds.school(g.id))g.effect=Shop.goods(g.kind,g.id).effect;
    if (g.kind==='gear') g.effect=Gear.effect(g.item);
    Tips.set(b,g.name,g.effect,Gear.detail(g.item),g.sold ? '已售' : own ? (Shop.free || Shop.limited ? '无法出售' : '出售可得 '+g.sell+' 金币') :
      Shop.free ? '免费领取' : (Shop.price(g)>Game.gold ? '金币不足 · ' : '')+Shop.price(g)+' 金币');
    if (g.kind === 'gear') {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      GearArt.icon(canvas,g.id,g.item);
      b.append(canvas);
    } else b.innerHTML = g.kind === 'magic' ? MagicArt.icon(g.id) :
      g.kind === 'item' ? Items.icon(g.id) : this.icon(g.id);
    const label = document.createElement('span');
    label.textContent = g.name;
    b.append(label);
    if (own) return;
    if (g.kind==='relic') b.insertAdjacentHTML('beforeend','<em>整局有效</em>');
    const price = Shop.price(g);
    b.classList.toggle('poor',!g.sold && price > Game.gold);
    b.insertAdjacentHTML('beforeend','<small>'+g.effect+'</small><b>'+
      (g.sold ? '已售' : Shop.free ? '免费' : this.icon('coin')+price)+'</b>');
  },

  // 放大旧商人线稿，给斗篷加纸色、阴影和斜排线。
  merchant(canvas) {
    canvas.width = canvas.height = 640;
    const ctx = canvas.getContext('2d');
    ctx.scale(4,4);
    EventArt.draw(canvas,'merchant');
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#38332e';
    ctx.fill(new Path2D('M45 70 Q81 -4 113 69 Q82 118 45 70 Z'));
    ctx.fillStyle = '#dfd1b9';
    ctx.fill(new Path2D('M30 74 Q45 16 78 9 Q118 22 128 72 L109 89 Q138 105 144 142 L16 142 Q23 103 51 87 Z'));
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = .8;
    ctx.strokeStyle = '#71614c';
    for (let i=0;i<6;i++) {
      ctx.stroke(new Path2D('M'+(36+i*2)+' 139 l-7 -6 M'+(110+i*2)+' 56 l5 10'));
    }
    ctx.stroke(new Path2D('M7 145Q90 142 152 144 M19 149L79 147 M110 149L135 148'));
  },

  // 出招与骰子结果放在棋盘外侧，不遮住数字按钮。
  notice(text,id) {
    document.querySelector('.shopNote')?.remove();
    const note = document.createElement('div');
    note.className = 'shopNote';
    if (id) note.innerHTML = id === 'dice' ? this.icon(id) : Items.icon(id);
    note.append(text);
    document.querySelector('.scene').append(note);
    note.animate({opacity:[0,1,1,0],translate:['0 10px','0 -6px']},Config.story.noticeMs)
      .onfinish = ()=>note.remove();
  },

  // 保留上一次对白，取消确认时恢复原货架。
  say(line) {
    Shop.line = line;
    this.panel.querySelector('p').textContent = line;
  },

  // 全屏纸面下方按背包、魔法、装备和遗物顺序排列。
  render(line=Shop.line) {
    const scroll=Config.phone.matches ? this.panel?.querySelector('.shelf')?.scrollTop : 0;
    document.querySelectorAll('.learnTip:not(.touchGuide)').forEach(note=>note.remove());
    Save.step('shop');
    this.hide();
    this.wallet();
    UI.rebuildHearts();
    GearArt.refresh();
    const el = this.panel = document.createElement('section');
    el.id = 'shop';
    el.innerHTML = '<div class="stall"><aside><p></p><canvas width="160" height="160"></canvas></aside>'+
      '<div class="shelf"></div></div><div class="account"></div><div class="bag"></div><footer></footer>';
    document.body.append(el);
    if(Lake.fake() && !Game.story.merchantPause){
      Game.story.merchantPause=true;
      Save.step('shop');
      const p=el.querySelector('p');
      p.textContent='……';
      setTimeout(()=>{if(el.isConnected && p.textContent==='……') this.say(line);},Config.lake.silence);
    } else this.say(line);
    const portrait = el.querySelector('canvas');
    if (Shop.free) {
      portrait.width = portrait.height = 320;
      Photo.portrait(portrait,true);
    } else this.merchant(portrait);
    const shelf=el.querySelector('.shelf');
    for (const [kind,title] of Object.entries({item:'武器和道具',gear:'装备',magic:'魔法',relic:'遗物'})) {
      if(Shop.limited && !Shop.stock.some(g=>g.kind===kind))continue;
      const group=document.createElement('div');
      group.className='rack '+kind;
      group.innerHTML='<strong>'+title+'</strong>';
      shelf.append(group);
      for (const g of Shop.stock.filter(g=>g.kind===kind)) this.card(group,g);
    }
    if(scroll) shelf.scrollTop=scroll;
    const bag=el.querySelector('.bag'), goods=Shop.inventory();
    for (const [title,count] of [['道具',Game.slots.length],['魔法',1],['装备',Gear.slots.length],['遗物',Game.relics.size]]) {
      const group=document.createElement('div');
      group.innerHTML='<strong>'+title+'</strong>';
      bag.append(group);
      if (!count) group.append('—');
      goods.splice(0,count).forEach((g,i)=>{
        this.card(group,g,true);
        if (!g && title==='装备') {
          const canvas=document.createElement('canvas'), slot=Gear.slots[i];
          canvas.width=canvas.height=96;
          GearArt.icon(canvas,slot,Config.gear[slot][0]);
          group.lastChild.append(canvas);
        }
      });
    }
    el.querySelector('.account').innerHTML = this.icon('coin')+Game.gold+
      '　♥ '+Game.hp+'/'+Game.maxHp+'　理智 '+Game.story.sanity+
      (Shop.free ? '　战利品 · +'+Shop.c.loot+' 金币' : Shop.limited ? (Game.spec.suppliedBuy?'　已补给':'　限购一件') : '　点击背包物品出售')+
      (!Shop.free && Shop.percent!==100 ? '　现价 '+Shop.percent+'%' : '');
    Tips.set(el.querySelector('.account svg'),'金币','可在商店购买物品',Game.gold+' 枚');
    const bar = el.querySelector('footer');
    if (!Shop.free && !Shop.limited) {
      this.button(bar,'整备',()=>ShopServices.open());
      this.button(bar,'讲价',()=>Shop.bargain(),Shop.percent!==100);
      this.button(bar,'典当',()=>Shop.pawn(),Shop.pawned.filter(Boolean).length===2);
      this.button(bar,'抢走一切',()=>Robbery.confirm()).className = 'danger';
    }
    this.button(bar,Shop.free?'拿够了':'离开',()=>Shop.leave());
  },

  // 背包替换与战斗前卸下商店。
  hide() {
    this.panel?.remove();
    this.panel = null;
  },

  // 确认框隔离键盘焦点。
  ask(text,actions) {
    const dialog = document.createElement('dialog');
    dialog.className = 'deal';
    dialog.textContent = text;
    const buttons = document.createElement('div');
    dialog.append(buttons);
    for (const [label,action,disabled] of actions) this.button(buttons,label,action,disabled);
    this.button(buttons,'取消',()=>dialog.remove());
    dialog.oncancel = ()=>dialog.remove();
    this.panel.append(dialog);
    dialog.showModal();
  },

  // 点空格切换笔记，点黄色目标格恢复作答。
  bargain(answer,spec,target) {
    this.say('解出来，算你便宜。');
    const shelf = this.panel.querySelector('.shelf');
    shelf.className = 'dealBoard';
    shelf.innerHTML = '<strong></strong><div></div><nav></nav>';
    this.panel.querySelector('footer').inert = this.panel.querySelector('.bag').inert = true;
    const board = shelf.querySelector('div'), n = spec.size;
    board.style.setProperty('--size',n);
    const puzzle=Shop.puzzle;
    let selected;
    // 再按相同数字擦除笔记，笔记不会修改题面。
    const select=cell=>{
      selected?.classList.remove('writing');
      selected=cell===selected?null:cell;
      selected?.classList.add('writing');
      puzzle.note=selected?digit=>{
        const marks=new Set(selected.textContent);
        if(!marks.delete(String(digit))) marks.add(String(digit));
        selected.textContent=[...marks].sort().join('');
      }:null;
    };
    answer.forEach((d,i)=>{
      const cell = document.createElement('span');
      if (i%n%spec.cols===0) cell.style.borderLeft='2px solid';
      if (Math.floor(i/n)%spec.rows===0) cell.style.borderTop='2px solid';
      if (i===target || d) {
        cell.textContent = i===target ? '?' : d;
        cell.className = i===target ? 'target' : 'clue';
      }
      if(!d) {
        if(i!==target) cell.className='memo';
        cell.onclick=()=>select(i===target?null:cell);
      }
      board.append(cell);
    });
    for (let d=1;d<=n;d++) this.button(shelf.querySelector('nav'),d,()=>Shop.answer(d));
    const tick = ()=>{
      if (Shop.puzzle!==puzzle) return;
      const left = Shop.puzzle.end-Date.now();
      if (left<=0) return Shop.answer(0);
      shelf.firstChild.textContent = (selected?'笔记中 · 点？作答':'答题中 · 点空格记笔记')+' · '+Math.ceil(left/1000)+' 秒';
      requestAnimationFrame(tick);
    };
    tick();
  },

  // 独立浮层让橡皮动画不覆盖玩家刚填的新数字。
  erase(cell,digit) {
    const el = document.createElement('b'), r = cell.getBoundingClientRect();
    el.className = 'rub';
    el.innerHTML = digit+this.icon('eraser');
    Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',lineHeight:r.height+'px'});
    document.body.append(el);
    el.lastChild.animate({translate:['-12px','12px','-12px','12px']},Config.flashMs);
    el.animate({opacity:[1,1,0]},Config.flashMs).onfinish=()=>el.remove();
  },

  // 六面骰使用圆点布局，最后一段停在实际结果上。
  roll(value,done) {
    const el = document.createElement('div'), c = Config.relics;
    el.className = 'rolling';
    document.body.append(el);
    const face = n=>{
      const dots = ['','4','08','048','0268','02468','023568'][n];
      el.innerHTML = Array.from({length:9},(_,i)=>dots.includes(i)?'<b></b>':'<i></i>').join('');
    };
    face(value);
    const spin = setInterval(()=>face(1+Math.floor(Math.random()*c.sides)),c.spinMs);
    setTimeout(()=>{clearInterval(spin); face(value);},c.rollMs*.65);
    el.animate({rotate:['-540deg','12deg','-5deg'],scale:[.4,1.3,1]},c.rollMs).onfinish=()=>{
      clearInterval(spin);
      el.remove();
      done();
    };
  },

  // 使用怪物局部坐标，货箱和斗篷跟随受击、倒地与蓄力。
  cloak(ctx,ink) {
    ctx.save();
    ctx.fillStyle = '#bd9564';
    const box = 'M398 28L437 24L447 35L445 95L405 100Z';
    ink(box,2,true);
    ink(box+' M402 43L446 39 M414 28L418 97 M430 26L433 95 M437 27L438 44',3);
    ctx.fillStyle = '#615d56';
    const hood = 'M342 64Q349 15 387 7Q415 16 423 67L409 78L431 115L400 109L392 116L345 112L361 78Z';
    ink(hood,2,true);
    ink(hood+' M355 79L385 90L412 77 M385 90L381 112 M367 86L356 105 M401 86L413 105',3);
    ctx.fillStyle = ctx.strokeStyle;
    ink('M353 57Q383 -9 412 56Q388 101 353 57Z',2,true);
    ctx.restore();
  },

  // 露出戴头巾的勇士，斗篷从脸前滑下。
  reveal(done) {
    this.hide();
    const el = this.panel = document.createElement('section');
    el.id = 'shop';
    el.className = 'blackout';
    el.innerHTML = '<div class="unveil"><canvas width="320" height="320"></canvas>'+
      '<canvas width="160" height="160"></canvas></div><h2>斗篷滑落下来。里面是你自己的脸。</h2>';
    document.body.append(el);
    const [face,cloak] = el.querySelectorAll('canvas');
    Photo.portrait(face,true);
    this.merchant(cloak);
    cloak.animate({translate:['0 0','0 150%'],rotate:['0deg','17deg']},
      {duration:Config.anim.fallMs,fill:'forwards',easing:'ease-in'});
    setTimeout(done,Config.anim.fallMs+Shop.c.revealMs);
  }
};
