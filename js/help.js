// 介绍页只使用示例棋盘，绝不读取本局解答。
const Help = {
  // 调试参数优先，只有点选才写入浏览器。
  init() {
    const key = 'sudoku-warrior-mode';
    let mode = new URLSearchParams(location.search).get('difficulty');
    try { mode ??= Config.storage.getItem(key); } catch {}
    if (Object.hasOwn(Config.modes,mode)) Config.mode = mode;
    const row = document.getElementById('modes');
    const subtitle = {easy:'时间宽裕，慢慢想',normal:'刚刚好',hard:'越快催得越紧，填对也不加时'};
    for (const [id,[name]] of Object.entries(Config.modes)) {
      const b = document.createElement('button');
      b.innerHTML = name+'<small>'+subtitle[id]+'</small>';
      b.setAttribute('aria-pressed',id===Config.mode);
      b.onclick = () => {
        if (Game.status !== 'start') return;
        Config.mode = id;
        try { Config.storage.setItem(key,id); } catch {}
        for (const other of row.children) other.setAttribute('aria-pressed',other===b);
      };
      row.append(b);
    }
    document.getElementById('help').onclick = () => this.open();
  },

  // 招式说明与实际战斗共用同一套参数。
  lines(id) {
    const {mobs:m,skills:s} = Config, n = Game.spec.size;
    const limit = m.limitMs[n]*(Config.mode==='hard'?Config.hard.reaction:1)/1000+' 秒内', loss = '你会少 '+m.penalty[Mobs.tier]+' 秒';
    const mult = k => ['','','翻倍','变三倍'][k] || '变为 '+k+' 倍';
    return {
      basics:['每一行、每一列、每个粗线框里，数字都不能重复。','点空格再点数字。手填收尾可追加攻击，完成一宫得盾。',
        '填错会掉 '+Config.wrongDamage+' 滴血。时间用完，会被它一口吃掉。'],
      imp:['瞄准一个格子。',limit+'填对那一格，反击它，伤害'+mult(m.multiplier)+'。',loss+'。'],
      shield:['举起写着数字的盾，挡掉一半的攻击。','在任意位置填对一个盾上的数字，盾就碎了。','盾一直在，你每两刀只有一刀有用。'],
      bat:['盯着你，等你停下来。',m.biteMs[n]/1000+' 秒内至少填对一格，它就不敢过来。','它吸走你 '+m.heal+' 滴血，补给自己。'],
      archer:['瞄准一整行或一整列。',limit+'，填对那一条上的任意一格。',m.arrowHitsHp(id) ? '优先消耗一层盾，无盾扣 '+m.arrowCost+' 滴血。' : loss+'。'],
      bomb:['往一个格子里扔炸弹。',limit+'填对那一格，把炸弹打回去，伤害'+mult(m.bombMultiplier)+'。',loss+'，旁边的格子会烧焦一会儿。'],
      thief:['偷走你 '+m.loot+' 秒，抱着沙漏躲起来。',m.chaseMs/1000+' 秒内连续填对 '+m.streak+' 格，中间不能填错，就能全部抢回来。','时间就真的没了。'],
      fire:['一口火烧掉几个空格。','先填别的格子，等火灭。','被烧的格子 '+s.fireMs/1000+' 秒内不能填。'],
      chain:['锁住你的一部分数字。','先填没被锁住的数字。','被锁的数字 '+s.chainMs/1000+' 秒内不能用。'],
      steal:['从你的背包里偷走一个道具。','打倒它，道具就会还给你。','在打倒它之前，那个道具不能用。'],
      challenge:[Config.challenge.rules[Game.spec.rule]?.[1],'填对数字，打倒挑战怪物。','挑战失败，本局结束。']
    }[id];
  },

  // 嵌套时停时同时平移起点和终点，避免重复补偿。
  open(auto=false) {
    const extra=Demo.extra(Game.spec);
    if (Game.status!=='playing' || Game.spec.witch && !extra || Game.spec.robbery || document.querySelector('dialog[open]')) return;
    Weapons.cancel();
    const all = extra ? [extra] : Game.spec.rule ? ['challenge'] : Game.spec.boss ? Skills.names : [Mobs.id || 'basics'];
    const ids = all.filter(id => !auto || id!=='challenge' && !Mobs.seen.has(id));
    const room=Game.spec.room;
    if (!ids.length && (!room || room.introduced)) return;
    const clock = Magic.lesson = {start:performance.now(),wall:Date.now()};
    Game.status = 'learning';
    const page = document.createElement('dialog');
    page.className = 'lesson';
    const name = Game.spec.boss ? document.querySelector('#boss b').textContent :
      Mobs.id ? Config.mobs.types[Mobs.id][1] : '怎么玩';
    page.innerHTML = '<canvas width="440" height="320"></canvas><h2>'+name+'</h2>';
    const marks = ['M2 12Q12 -3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M3 12L10 19L22 4','M2 21L12 2L22 21ZM12 9V14M12 17v1'];
    for (const id of ids) {
      if(extra){Demo.canvas(page,id);continue;}
      const block = document.createElement('section');
      block.innerHTML = '<div><b>'+(Config.skills.names[id] || '')+'</b><canvas width="380" height="176"></canvas></div><article>'+
        this.lines(id).map((line,i)=>'<p><svg viewBox="0 0 24 24"><path d="'+marks[i]+'"/></svg><b>'+
          (id==='basics'?['规则','操作','小心']:['它会','你要','否则'])[i]+'</b>'+line+'</p>').join('')+'</article>';
      page.append(block);
    }
    if(room){
      DungeonArt.explain(page,room);
      if(Demo.desktop())Demo.canvas(page.lastElementChild,room.kind);
    }
    if (!auto) page.insertAdjacentHTML('beforeend','<div class="combatHelp">怪物会看你的速度：填得快，它也会催得紧。<br>手填第 5 连起伤害 ×'+Config.combo.multiplier+'，第 10 连引雷填最多 2 格，填错就断。<br>武器自动填格每格 '+Config.battle.weapon+' 伤害，落雷每格 '+Config.battle.bolt+' 伤害，均不暴击、不叠连击。填完棋盘也能获胜。<br><b>棋盘共鸣</b>　手填完成行、列或集齐同一数字可追击。完成一宫获得本关护盾，最多同时保留一层。<br>同时完成两组、三组，分别追加 2、5 倍基础剑伤。三组同时集齐该数字触发天罚，追加 8 倍。每组每关只奖励一次。<br><b>遗物</b>　悬停或长按查看进度。金点表示本关已发动。每格只计首次手填，自动填格不计。</div>');
    const ready = document.createElement('button');
    ready.textContent = '准备好了，开始';
    page.append(ready);
    page.oncancel = e => e.preventDefault();
    document.body.append(page);
    page.showModal();
    page.onkeydown = e => {
      if (e.key==='Enter' || e.key===' ') e.preventDefault();
      if (e.key==='Enter' && !e.repeat) ready.click();
    };
    ready.onclick = () => {
      const dt = performance.now()-clock.start;
      if (dt < Config.helpDelay) return;
      page.close();
      page.remove();
      ids.forEach(id=>Mobs.seen.add(id));
      if (!Game.debugRun) {
        try { Config.storage.setItem(Mobs.key,JSON.stringify([...Mobs.seen])); } catch {}
      }
      if(room)room.introduced=true;
      this.unfreeze(clock);
      Game.status = 'playing';
      if (auto) Relics.freeze();
      Items.refresh();
      document.getElementById('pause').hidden=false;
      Save.battle();
    };
    const scene = document.createElement('canvas');
    scene.width=960;
    scene.height=320;
    const portrait = page.querySelector('canvas').getContext('2d');
    const demos = page.querySelectorAll('section canvas');
    // 怪物沿用战斗笔触，示例独立循环。
    const frame = now => {
      if (!page.open) return;
      drawBattle(scene,{witch:!!extra,mob:Mobs.id,example:2,boss:Game.spec.boss,final:Game.spec.final,challenge:!!Game.spec.rule,
        now,heroX:0,enemyX:0,dx:0,dy:0,hop:0,defeat:0,death:0,swing:0,lean:0,arc:0,brace:0,mouth:.45,swallow:0});
      portrait.clearRect(0,0,440,320);
      portrait.drawImage(scene,Game.spec.boss?450:550,0,440,320,0,0,440,320);
      demos.forEach((canvas,i)=>{
        const id=ids[i],elapsed=now-clock.start;
        if(Demo.desktop()&&Demo.names[id])Demo.draw(canvas,id,elapsed,Game.spec.size,Mobs.tier);
        else this.demo(canvas,id,elapsed%Config.demoMs/Config.demoMs);
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },

  // 暂停页与介绍页共用时钟补偿，冻结期间不消耗怀表。
  unfreeze(clock) {
      const dt=performance.now()-clock.start, wall=Date.now()-clock.wall;
      Anim.delay(dt);
      Magic.offset += dt;
      Game.deadline += wall;
      Game.startedAt += wall;
      Guide.since += dt;
      if (Magic.pause) {
        Magic.pause.start += dt;
        Magic.pause.wall += wall;
        if (Magic.watch) Magic.watch += wall;
      }
      Magic.lesson = null;
  },

  // 左边显示招式，右边逐格落笔，完成后画勾。
  demo(canvas,id,t) {
    const c=canvas.getContext('2d'), red='#b94130', green='#247254';
    c.setTransform(2,0,0,2,0,0);
    c.clearRect(0,0,190,88);
    c.lineJoin=c.lineCap='round';
    c.textAlign='center';
    c.font='bold 19px sans-serif';
    const stroke=(d,color,w=2)=>{
      c.strokeStyle=color;
      c.lineWidth=w;
      c.stroke(new Path2D(d));
    };
    const shapes={
      shield:'M9 21H51V43Q49 57 30 65Q11 57 9 43Z',
      bat:'M30 39Q16 17 2 29L8 49Q19 42 30 59Q41 42 52 49L58 29Q44 17 30 39Z',
      bomb:'M29 31a16 16 0 1 0 1 0q-2 -13 12 -11M46 16l4 -5M49 21h6',
      thief:'M15 20H45Q43 34 30 42Q44 50 45 64H15Q16 50 30 42Q16 34 15 20Z',
      chain:'M14 37H46V64H14ZM20 37V28a10 10 0 0 1 20 0V37',
      fire:'M28 65Q5 57 18 32L25 41Q35 30 28 15Q66 54 28 65Z',
      steal:'M13 35H47V63H13ZM21 34V25H39V34M21 46H39',
      archer:'M12 19Q43 40 12 65ZM4 42H65L56 36M65 42L56 48',
      basics:'M10 56L40 23L50 33L19 65L7 69Z'
    };
    const done=t>.78, avoid=id==='fire'||id==='chain';
    c.save();
    const retreat = Math.max(0,(t-.78)/.22);
    const travel = id==='steal' ? 58*(1-Math.min(1,t*4)+retreat) : -20*retreat;
    c.translate(travel,3*Math.sin(t*12));
    if(id==='shield'&&done)c.rotate(-retreat*.8);
    if(id!=='bomb') stroke(shapes[id]||'M30 26a16 16 0 1 0 .1 0M30 20V37M30 47V64M8 42H25M35 42H52',done?green:red,3);
    c.fillStyle='#483e35';
    if(id==='shield'||id==='chain') c.fillText(id==='shield'?2:3,30,55);
    c.restore();
    // 每行、每列、每个粗线宫都是一组完整的 1～4。
    const grid=[1,2,3,4,3,4,1,2,4,3,2,1,2,1,4,3];
    const moves=id==='thief' ? [8,9,10].slice(-Config.mobs.streak) : [10];
    const progress=Math.min(1,Math.max(0,(t-.2)/.52));
    const focus=moves[Math.min(moves.length-1,Math.floor(progress*moves.length))];
    c.font='bold 15px sans-serif';
    for(let i=0;i<grid.length;i++) {
      const x=75+i%4*20, y=4+Math.floor(i/4)*20, move=moves.indexOf(i);
      const blocked=avoid && i===2;
      const danger=id==='archer' ? i>=8&&i<12 : avoid ? blocked : move>=0;
      if(danger&&!done) {
        c.fillStyle=blocked?'#ba9780':'#ffdacc';
        c.fillRect(x,y,20,20);
      }
      if(blocked&&!done) {
        if(id==='fire')stroke('M124 21Q116 18 123 10L125 14L127 7Q135 19 124 21Z',red);
        else stroke('M120 12H130V20H120ZM122 12V9a3 3 0 0 1 6 0V12',red);
      } else if(id==='bomb' && i===10 && t<.78) {
        continue;
      } else if(move<0 || progress*moves.length>=move+.64) {
        c.fillStyle=move<0?'#483e35':green;
        c.fillText(grid[i],x+10,y+15);
      }
    }
    stroke('M95 4V84M135 4V84M75 24H155M75 64H155','#726651',1);
    stroke('M75 4L155 4V84H75ZM115 4V84M75 44H155','#483e35',2.5);
    if(id==='bomb') {
      const u=Math.min(1,t*5)*(1-Math.min(1,retreat*2));
      c.save();
      c.translate(30+95*u,48+6*u-24*Math.sin(Math.PI*u));
      const k=1-.56*u;
      c.scale(k,k);
      c.translate(-30,-46);
      stroke(shapes.bomb,done?green:red,4);
      c.restore();
    }
    if(done)stroke('M159 45L168 55L186 28',green,5);
    else if(t>.2 && progress<1) {
      c.translate(75+focus%4*20+10,54);
      stroke('M0 0L27 10L18 14L26 24L19 29L11 18L6 26Z','#2679af',3);
    }
  }
};
