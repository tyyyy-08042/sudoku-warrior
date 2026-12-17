const MagicArt = (() => {
  const c = Config.magic;
  const clamp = t => Math.max(0, Math.min(1,t));
  const paths = {
    quill: 'M6 44 Q14 22 35 11 M13 32 Q9 9 43 4 L38 16 L30 19 L36 20 Q29 31 13 32 M4 45 Q14 41 20 44 T42 41',
    blade: 'M5 43 L16 32 M9 25 L24 40 M14 29 L34 5 L44 4 Q43 24 21 35 Z M23 27 L36 13 M4 39 L9 44',
    wings: 'M23 36 Q24 17 3 7 Q2 18 11 22 L5 20 Q6 29 15 30 L10 31 Q13 39 23 36 Z M25 36 Q24 17 45 7 Q46 18 37 22 L43 20 Q42 29 33 30 L38 31 Q35 39 25 36 Z',
    watch: 'M24 11 C12 11 12 1 24 2 C36 1 36 11 24 11 L24 14 M19 12 L29 12 M24 14 C44 13 45 45 24 45 C3 45 4 13 24 14 Z M24 20 L24 30 L32 34 M13 29 L15 29 M24 39 L24 40 M34 29 L36 29',
    phoenix: 'M21 44 Q3 38 9 19 L15 27 Q11 14 25 3 Q22 17 34 21 L35 12 Q47 32 28 43 Q37 31 24 21 Q26 28 21 31 L18 28 Q15 36 21 44 Z'
  };
  const star = '<path d="M0 -6 L2 -1 L6 0 L1 2 L0 6 L-2 1 L-6 0 L-1 -2 Z"/>';
  const frame = '<svg class="rim" viewBox="0 0 80 72" preserveAspectRatio="none">' +
    '<path d="M4 4 Q42 2 76 5 L77 68 Q43 66 3 69 Z M6 6 L74 5 L75 65 L5 67 Z"/>' +
    [[4,4],[76,4],[4,68],[76,68]].map(p => '<g transform="translate('+p+')">'+star+'</g>').join('') + '</svg>';

  // 卡片、魔法格和飞行中的羽毛笔共用笔画。
  function icon(id) {
    return '<svg class="rune" viewBox="0 0 48 48"><path d="'+paths[id]+'"/></svg>';
  }

  // 短提示不抢输入焦点。
  function notice(message) {
    const el = document.createElement('b');
    el.className = 'magic-note';
    el.textContent = message;
    document.body.append(el);
    el.animate({opacity:[0,1,1,0]},c.noticeMs).onfinish = () => el.remove();
  }

  // 笔尖沿相邻两次落笔的位置移动。
  function pen(f) {
    if (f.t === 1) return f.pen?.remove();
    if (!f.pen) {
      f.pen = document.createElement('div');
      f.pen.className = 'magic-pen';
      f.pen.innerHTML = icon('quill');
      document.body.append(f.pen);
    }
    const cells = document.getElementById('board').children;
    const box = i => cells[f.cells[Math.max(0,i)]].getBoundingClientRect();
    const a = box(f.next-1), b = box(f.next), u = f.t*f.cells.length-f.next;
    f.pen.style.left = a.x+(b.x-a.x)*u+b.width/2+'px';
    f.pen.style.top = a.y+(b.y-a.y)*u+b.height/2+'px';
    f.pen.style.rotate = Math.sin(u*Math.PI)*12+'deg';
  }

  // 取消错误数字的清理回调，避免擦掉新答案。
  function write(i) {
    const cell = document.getElementById('board').children[i];
    clearTimeout(cell.flashTimer);
    cell.classList.remove('error','burnt');
    cell.textContent = Game.answer[i];
    cell.animate({color:[c.ink,c.ink,'inherit'],scale:[.65,1.2,1]},c.popMs);
  }

  // 斩击命中时连同棋盘震动。
  function shake() {
    const translate = [0,-1,.75,-.375,0].map(k => k*c.shakePx+'px '+(-k*c.shakePx/2)+'px');
    document.querySelector('main').animate({translate},c.shakeMs);
  }

  // 紫光下保留墨线外轮廓。
  function glow(ctx,path) {
    const shape = new Path2D(path);
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#f6edff';
    ctx.fill(shape);
    ctx.lineWidth = 6;
    ctx.strokeStyle = c.glow;
    ctx.stroke(shape);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#201a24';
    ctx.stroke(shape);
  }

  // 从手腕抬刀，翻腕后沿斜线落下。
  function blade(ctx,t) {
    ctx.save();
    ctx.translate(135,76);
    ctx.rotate(-.34-.12*Math.sin(Math.PI*clamp(t/c.impact))+.97*clamp((t-c.impact+c.swing)/c.swing));
    glow(ctx,'M-14 0 L12 0 M8 -19 L9 20 M10 -8 L114 -13 L131 -22 Q123 14 10 9 Z M24 3 Q66 4 105 -8');
    ctx.restore();
  }

  // 为飞越、跳劈、倒地与吞食设置骨架姿态。
  function pose(s,f) {
    const t = f.t;
    s.magic = f;
    s.brace = 0;
    if (f.id === 'blade') {
      s.correct = true;
      const jump = Math.sin(Math.PI*clamp(t/c.impact));
      s.jump = c.jumpPx*jump;
      s.heroX += (c.slashX-s.heroX)*Math.sin(Math.PI*t);
      if (f.damage) {
        s.damage = (t-c.impact)/(1-c.impact);
        s.amount = f.damage;
        s.enemyX += Math.sin(s.damage*Math.PI)*Config.anim.recoilPx;
      }
    }
    if (f.id === 'wings') {
      s.flight = clamp((t-c.spread)/(1-c.spread));
      s.tilt = .27*Math.sin(Math.PI*t);
      s.mouth = .65;
      s.shield = 0;
    }
    if (f.id !== 'phoenix') return;
    const down = clamp(t/c.burst), rise = clamp((t-c.burst)/c.rise);
    if (f.eaten) {
      s.swallow = down-rise;
      s.heroX += (Config.pull.endX-Config.pull.startX-s.heroX)*(1-rise);
      s.eat = 0;
      s.cheek = 0;
      s.mouth = Config.pull.gape*(Math.sin(Math.PI*down)+Math.sin(Math.PI*rise));
      s.tilt = .45*Math.sin(Math.PI*rise);
      s.jump = c.jumpPx*Math.sin(Math.PI*rise);
    } else s.death = down-rise;
  }

  // 缩小腾空的一行人，为头顶留出飞行空间。
  function fly(ctx,s,hero) {
    if (s.flight === 1) return;
    const u = s.flight, arc = Math.sin(Math.PI*u), scale = 1-(1-c.flightScale)*arc;
    const x = s.heroX+80;
    ctx.save();
    ctx.translate(x+(c.flyPx-x)*u,122-c.liftPx*arc);
    ctx.scale(scale,scale);
    ctx.translate(-x,-122);
    ctx.save();
    ctx.translate(x,80);
    const spread = clamp(s.magic.t/c.spread);
    for (const side of [-1,1]) {
      ctx.save();
      ctx.scale(side*spread,spread);
      ctx.rotate(.22*Math.sin(u*Math.PI*2*c.flapCount));
      glow(ctx,'M0 0 Q17 -53 93 -64 Q90 -40 59 -30 L76 -32 Q68 -12 41 -11 L54 -8 Q34 7 0 0 Z');
      ctx.restore();
    }
    ctx.restore();
    Princess.companions(ctx,s);
    hero();
    ctx.restore();
    ctx.save();
    ctx.font = 'bold 18px ' + Config.handFont;
    ctx.fillText('？！',417,14);
    ctx.restore();
  }

  // 斩痕逐渐淡去，复活火苗从地面或嘴边向上迸发。
  function effects(ctx,s) {
    const f = s.magic;
    ctx.save();
    if (f.damage) {
      ctx.globalAlpha = 1-s.damage;
      glow(ctx,'M243 -9 Q329 84 467 134 Q319 96 243 -9 Z');
    }
    if (f.id === 'phoenix' && f.t >= c.burst) {
      const u = (f.t-c.burst)/(1-c.burst);
      ctx.globalAlpha = Math.sin(Math.PI*u);
      ctx.translate(s.heroX+80,120-(s.jump || 0));
      for (let i=-3;i<=3;i++) {
        ctx.save();
        ctx.translate(i*18*u,-Math.abs(i)*u*12);
        ctx.scale(.55,Math.sin(Math.PI*u)*(.85+.28*Math.cos(i+u*20)));
        glow(ctx,'M0 0 Q-32 -6 -17 -47 L-12 -28 Q-4 -40 0 -80 Q26 -22 14 -15 L23 -28 Q21 -2 0 0 Z');
        ctx.restore();
      }
    }
    ctx.restore();
  }

  return { frame, icon, notice, pen, write, shake, pose, blade, fly, effects };
})();
