const Princess = (() => {
  const c = Config.story;
  let capture, hit, notice, speech;
  const cfg = Config.randomEvents;
  const groups = {
    normal: ['快到了……','你的手好冷。','你还记得阳光吗？','别回头。'],
    low: ['你的眼睛……怎么变红了？','你看我的眼神好奇怪。'],
    high: ['我好像在哪里见过你。','等出去了，我们去看海吧。']
  };

  // 从获救后的指定间隔开始，每组独立抽完再补满。
  function prepareSpeech() {
    speech = null;
    const { story, level, spec } = Game;
    const rescueLevel = Number(Object.keys(c.levels).find(k => c.levels[k] === 'princess'));
    const distance = level - rescueLevel;
    if (spec.rule || story.princess !== '救了' || distance <= 0 || distance % cfg.speechEvery) return;
    const group = story.sanity <= cfg.low ? 'low' : story.sanity >= cfg.high ? 'high' : 'normal';
    if (!story.lines[group]?.length) story.lines[group] = [...groups[group]];
    const bag = story.lines[group];
    const start = StoryArt.started + Config.anim.entryMs + (spec.boss ? c.speechMs : 0);
    speech = { start, text: story.fake && Math.random()<Config.lake.lineChance ?
      Skills.sample(['快到了，就快到了。','你会带我回家的，对吧？'],1)[0] : bag.splice(Math.floor(Math.random()*bag.length),1)[0] };
  }

  // 以公主的战斗坐标定位气泡，固定字的屏幕大小，避开反击时左移的血条。
  function bubble(ctx,s,x) {
    if (!speech || s.now < speech.start || s.now >= speech.start + cfg.speechMs ||
        s.story.princess !== '救了' || Game.status !== 'playing') return;
    const matrix = ctx.getTransform();
    const head = (matrix.a*x + matrix.e)/2;
    const bar = (matrix.a*(301+s.enemyX) + matrix.e)/2;
    const width = 14 + speech.text.length*14;
    const scale=Config.phone.matches ? Math.min(1.55,(bar-14)/width) : 1;
    const left = Math.max(4, Math.min(head-26,bar-width*scale-8));
    if (left+width*scale >= bar-3) return;
    ctx.save();
    ctx.setTransform(2,0,0,2,left*2,2);
    ctx.scale(scale,scale);
    const tail = Math.round(Math.min(width-13, Math.max(12,(head-left)/scale)));
    const path = sketch(`M0 6 Q0 0 6 0 L${width-6} 0 Q${width} 0 ${width} 6 L${width} 19 Q${width} 25 ${width-6} 25 L${tail+8} 25 L${tail} 30 L${tail-4} 25 L6 25 Q0 25 0 19 Z`,s.now);
    ctx.fillStyle = '#fffaf0';
    ctx.fill(path);
    ctx.lineWidth = 1.6;
    ctx.stroke(path);
    ctx.fillStyle = '#211f1b';
    ctx.font = 'bold 14px ' + Config.handFont + ', sans-serif';
    ctx.fillText(speech.text,7,18);
    ctx.restore();
  }

  // 上限与现有血量分别向下取整。
  function rescue() {
    const s = Game.story;
    s.princess = '救了';
    s.princessHp = Math.floor(Game.hp / 2);
    s.princessMax = Math.floor(Game.maxHp / 2);
    Game.hp -= s.princessHp;
    Game.maxHp -= s.princessMax;
  }

  // 鸡腿单独计算公主的回血量。
  function heal() {
    const s = Game.story;
    if (s.princess !== '救了') return 0;
    const gain = Math.min(c.princessHeal, s.princessMax - s.princessHp);
    s.princessHp += gain;
    return gain;
  }

  // 每次填错切换目标，挡下的攻击也占一次轮次。
  function counter(penalty=1) {
    const s = Game.story;
    if (s.princess !== '救了') return false;
    const target = s.nextPrincess;
    s.nextPrincess = !target;
    if (!target) return false;
    hit = Magic.now() + Config.anim.counterMs * Config.anim.contact;
    if (Game.shielded) {
      Game.spendShield();
      hit = null;
    } else {
      s.princessHp = Math.max(0, s.princessHp - penalty*(Game.spec.rule === 'rage' ? Config.challenge.rage : Config.wrongDamage));
      if (!s.princessHp) {
        s.princess = '被抓走';
        capture = hit;
        notice = document.createElement('div');
        notice.className = 'notice';
        notice.textContent = '公主被抓走了。';
        document.querySelector('.scene').append(notice);
        const label = notice;
        // 抓走动画结束后收起空心，分出去的上限仍然保留。
        setTimeout(() => {
          if (notice === label && Game.status === 'playing') UI.rebuildHearts();
        }, c.captureMs);
        label.animate({ opacity: [0,1,1,0] }, { delay: c.captureMs, duration: c.noticeMs, fill: 'both' })
          .onfinish = () => label.remove();
      }
    }
    return true;
  }

  // 切关清理动作，轮流攻击的顺序留在剧情状态中。
  function reset() {
    capture = hit = null;
    notice?.remove();
  }

  // 以脚底为原点，吞食时屈膝抱头。
  function figure(ctx, crouch) {
    ctx.save();
    ctx.lineWidth = 3;
    if (crouch) ctx.scale(1,.68);
    ctx.stroke(new Path2D('M-6 -18 L-10 0 M6 -18 L11 0 M0 -43 L-16 -17 L16 -17 Z M-11 -70 L-14 -81 L-5 -76 L0 -85 L5 -76 L14 -81 L11 -70 Z'));
    ctx.beginPath();
    ctx.arc(0,-57,15,0,Math.PI*2);
    ctx.stroke();
    ctx.stroke(new Path2D(crouch ? 'M-5 -59 L-1 -56 L-5 -54 M9 -59 L5 -56 L9 -54 M0 -39 L-21 -51 L-12 -68 M0 -39 L21 -51 L12 -68' :
      'M1 -59 L1 -56 M9 -59 L9 -56 M0 -38 L-15 -28 M0 -38 L17 -31 L24 -39'));
    ctx.restore();
  }

  // 阿比的尾巴围绕根部摆动，叫声只在吞食时出现。
  function dog(ctx, now, bark) {
    ctx.save();
    ctx.lineWidth = 2.6;
    ctx.stroke(new Path2D('M-12 0 L-10 -11 L5 -11 L9 -16 M2 -11 L5 0'));
    ctx.save();
    ctx.translate(-10,-11);
    ctx.rotate(Math.sin(now/70)*.7);
    ctx.stroke(new Path2D('M0 0 Q-10 -1 -9 -10'));
    ctx.restore();
    ctx.beginPath();
    ctx.arc(11,-21,9,0,Math.PI*2);
    ctx.stroke();
    ctx.fill(new Path2D('M6 -28 C-6 -30 -4 -8 4 -15 Z M15 -24 L18 -22 L15 -20 Z M19 -21 L24 -20 L20 -17 Z'));
    if (bark) {
      ctx.font = 'bold 14px ' + Config.handFont;
      ctx.fillText('汪',15,-35);
      ctx.fillText('汪',31,-43+3*Math.sin(now/60));
    }
    ctx.restore();
  }

  // 头顶的粉心跟着画布坐标走，Boss 战缩小画面时也对得上。
  function follow(ctx,x,y) {
    if (ctx.canvas.id !== 'battle') return;
    const m = ctx.getTransform(), el = document.getElementById('princessHp');
    const box = ctx.canvas;
    el.style.left = box.offsetLeft+(m.a*x+m.e)/box.width*box.offsetWidth+'px';
    el.style.top = box.offsetTop+(m.d*y+m.f)/box.height*box.offsetHeight+'px';
  }

  // 跟随吸力坐标，不跟随挥剑冲刺。抓走时先向上拎，再拖出右侧。
  function companions(ctx, s) {
    const story = s.story;
    const x = 12 + s.walk;
    const age = s.now - hit;
    const hurt = hit && age >= 0 && age < Config.anim.hurtMs;
    const t = capture ? Math.max(0,(s.now-capture)/c.captureMs) : 0;
    // 怪物拖着公主越过右边缘后跑回原位，新的攻击可打断回程。
    if (t > .55 && t < 1.3 && !s.swing && !s.cast && !s.defeat && s.eat === undefined) {
      const run = Math.min(1,(t-.55)/.45,(1.3-t)/.3);
      s.enemyX += 330*run;
      s.hop -= Math.abs(Math.sin(run*12))*8;
    }
    if (story.princess === '救了' || (capture && t < 1)) {
      ctx.save();
      const px = x + (650-x)*t*t - (hurt ? 6*Math.sin(age/Config.anim.hurtMs*Math.PI) : 0);
      const py = 121 - Math.min(1,t*4)*34;
      if (s.grab || t) s.claw = { x: px, y: py - (t ? 68 : 50), reach: t ? 1 : s.grab };
      follow(ctx,px,py-80);
      ctx.translate(px,py);
      if (hurt) ctx.strokeStyle = '#cd3333';
      ctx.scale(.9,.9);
      if(story.princess==='救了'){
        const age=s.now-StoryArt.started;
        ctx.save();
        ctx.globalAlpha=.18;
        ctx.transform(1,0,.47,.72,0,0);
        ctx.fillStyle='#111';
        ctx.fill(new Path2D('M-13 0L0 -37L13 0ZM-12 -44a12 12 0 1 0 24 0a12 12 0 1 0 -24 0'));
        if(story.fake && age>=Config.lake.horns && age%Config.lake.horns<Config.lake.flash)
          ctx.fill(new Path2D('M-11 -48L-16 -66L-2 -52M11 -48L16 -66L2 -52'));
        ctx.restore();
      }
      if(s.glance){
        ctx.translate(0,-40);ctx.rotate(s.glance*.44);ctx.translate(0,40);
      }
      figure(ctx, s.eat !== undefined);
      ctx.restore();
    }
    if (story.abby === '救了') {
      ctx.save();
      // 冲到怪物身前咬住，短暂停留后跳回脚边。
      const guard = c.guard;
      const leap = s.fx === '汪！' ? Math.sin(Math.PI*s.t) : 0;
      ctx.translate(x-32 + (336+s.enemyX-x)*leap, 126-guard.jumpPx*leap);
      if(s.lightRun){
        ctx.translate((429-x)*s.lightRun,18*s.lightRun-Math.abs(Math.sin(s.now/60))*5);
        if(s.lightRun>.86){
          ctx.fillStyle='#ffc244';ctx.beginPath();ctx.arc(19,-15,5,0,Math.PI*2);ctx.fill();
        }
      }
      if (leap > guard.biteAt) {
        ctx.rotate(guard.tilt*Math.sin(s.t*guard.shake));
        ctx.stroke(new Path2D('M19 -17 L27 -13 M26 -23 l5 -5 M29 -19 h7'));
      }
      dog(ctx,s.now,s.eat !== undefined);
      ctx.restore();
    }
  }

  // 在世界坐标中延长前臂，确保爪尖越过勇士抵达公主。
  function claw(ctx,s) {
    const { x,y,reach } = s.claw;
    const root = 385+s.enemyX;
    const tip = root+(x-root)*reach-48*(1-reach);
    const h = 75+(y-75)*reach;
    ctx.save();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(root,86);
    ctx.quadraticCurveTo((root+tip)/2, h-60,tip,h);
    ctx.stroke();
    ctx.translate(tip,h);
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D('M0 0 L-14 8 M0 0 L-4 15 M0 0 L8 12'));
    ctx.restore();
  }
  return { prepareSpeech, bubble, rescue, heal, counter, reset, figure, dog, companions, claw };
})();
