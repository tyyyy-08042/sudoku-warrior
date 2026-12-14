const Princess = (() => {
  const c = Config.story;
  let capture, hit, notice;

  // 上限与现有血量分别向下取整。
  function rescue() {
    const s = Game.story;
    s.princess = '救了';
    s.princessHp = Math.floor(Game.hp / 2);
    s.princessMax = Math.floor(Game.maxHp / 2);
    Game.hp -= s.princessHp;
    Game.maxHp -= s.princessMax;
  }

  // 鸡腿是公主唯一的回血来源。
  function heal() {
    const s = Game.story;
    if (s.princess !== '救了') return 0;
    const gain = Math.min(c.princessHeal, s.princessMax - s.princessHp);
    s.princessHp += gain;
    return gain;
  }

  // 每次填错切换目标，挡下的攻击也占一次轮次。
  function counter() {
    const s = Game.story;
    if (s.princess !== '救了') return false;
    const target = s.nextPrincess;
    s.nextPrincess = !target;
    if (!target) return false;
    hit = performance.now() + Config.anim.counterMs * Config.anim.contact;
    if (Game.shielded) {
      Game.shielded--;
      hit = null;
    } else {
      s.princessHp = Math.max(0, s.princessHp - (Game.spec.rule === 'rage' ? Config.challenge.rage : 1));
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
      ctx.font = 'bold 14px KaiTi';
      ctx.fillText('汪',15,-35);
      ctx.fillText('汪',31,-43+3*Math.sin(now/60));
    }
    ctx.restore();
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
      ctx.translate(px,py);
      if (hurt) ctx.strokeStyle = '#cd3333';
      ctx.scale(.9,.9);
      figure(ctx, s.eat !== undefined);
      ctx.restore();
    }
    if (story.abby === '救了') {
      ctx.save();
      ctx.translate(x-32,126);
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
  return { rescue, heal, counter, reset, figure, dog, companions, claw };
})();
