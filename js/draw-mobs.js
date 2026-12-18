const MobArt = (() => {
  const c = Config.mobs, red = '#c92224', paper = '#fffdf4';
  const clamp = t => Math.min(1, Math.max(0,t));

  // 把预备、飞扑、回撤和受击叠加到原有骨架上。
  function pose(s) {
    const {id,active,effect,due} = Mobs;
    s.mob = id;
    if (id === 'bat' && s.eat === undefined) s.hover = -9 + 3*Math.sin(s.now/c.wingMs);
    if (Game.status !== 'playing' || Weapons.stunned) {
      s.mobOverlay=Skills.burns.size;
      return;
    }
    const thief = id === 'thief';
    if (id !== 'bat' && id !== 'shield' && (!thief || Game.seconds >= c.minTime)) {
      s.prepare = clamp(1-(due-s.now)/c.windupMs);
      s.tilt = Config.skills.lean*s.prepare;
      if (thief) s.enemyX -= s.prepare**3 * (Config.anim.counterPx-s.walk);
    }
    if (active && thief) s.enemyX -= (1-clamp((s.now-active.start)/c.flightMs))*(Config.anim.counterPx-s.walk);
    if (effect) {
      const t = clamp((s.now-effect.start)/c.effectMs);
      if (t < 1) {
        s.fx = effect.name;
        s.t = t;
        const rush = Math.sin(Math.PI * Math.sqrt(t));
        if (s.fx === '命中') {
          if (id==='archer') {
            if (t>.55) s.recoil=.65*Math.sin((t-.55)*Math.PI/.45);
          } else {
            if (id==='bomb') s.recoil=1.1*rush;
            s.enemyX -= rush * (Config.anim.counterPx-s.walk);
            s.mouth += rush;
            s.heroX += c.pullPx*Math.sin(t*Math.PI);
            s.swing = rush;
            s.correct = false;
            s.red = rush > .85;
          }
        } else if (s.fx === '打断！') s.tilt = rush*Config.anim.leanAngle;
      }
    }
    if (id==='archer' && (active || s.prepare)) s.tilt=.12*(active?1:s.prepare);
    s.mobOverlay = Skills.burns.size || (active && !thief) ||
      (effect?.targets?.length && (s.fx === '打断！' || s.fx === '命中'));
  }

  // 背部轮廓跟随怪物一起倾斜、倒下。
  function back(ctx,s,ink) {
    ctx.save();
    if (s.mob === 'bat') {
      for (const side of [-1,1]) {
        ctx.save();
        ctx.translate(390,88);
        ctx.scale(side,1);
        ctx.rotate(.43*Math.sin(s.now*2*Math.PI/c.wingMs));
        ink('M0 0 Q28 -58 78 -50 Q57 -38 71 -14 Q50 -27 45 -1 Q26 -17 23 6 Z',3,true);
        ctx.strokeStyle = paper;
        ink('M12 -7 Q33 -34 61 -42 M42 -29 L45 -10',2);
        ctx.restore();
      }
    } else if (s.mob === 'archer') {
      ink('M393 91 L436 41 L451 54 L409 104 Z',3,true);
      ink('M437 47 L457 20 M445 52 L469 30 M449 31 L449 19 M449 31 L460 28 M460 38 L471 37',3);
    } else if (s.mob === 'thief') {
      ctx.fillStyle = paper;
      ink('M426 62 L420 46 L441 50 L434 63 C490 112 400 122 409 84 Z',3,true);
      ink('M426 62 L420 46 L441 50 L434 63 C490 112 400 122 409 84 Z M421 62 L439 65 M440 96 L448 87',3);
    } else if (s.mob === 'bomb') {
      ink('M358 86 C356 40 428 41 425 84 C423 126 358 125 358 86 Z',3,true);
      ctx.strokeStyle = paper;
      ink('M406 83 Q404 96 393 99',3);
    }
    ctx.restore();
  }

  // 沙漏在怀中、回收途中共用。
  function glass(ctx,ink,x,y) {
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle = paper;
    ink('M-10 -14 L10 -14 L1 0 L10 14 L-10 14 L-1 0 Z',2,true);
    ink('M-12 -14 L12 -14 M-12 14 L12 14 M-10 -14 L10 14 M10 -14 L-10 14 M-5 10 L5 10',3);
    ctx.restore();
  }

  // 前景道具留出嘴部，吞食时跟随头部动作。
  function front(ctx,s,ink) {
    ctx.save();
    switch (s.mob) {
      case 'shield':
        if (s.example || Mobs.shield) {
          const rim = 'M304 44 L355 46 L354 102 L331 114 L305 103 Z';
          ctx.fillStyle = paper;
          ink(rim,3,true);
          ink(rim,4);
          ink('M310 51 L349 52 L348 97 L331 106 L311 98 Z',2);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.font = 'bold 36px Arial';
          ctx.fillText(s.example || Mobs.shield,319,91);
        }
        break;
      case 'bat':
        if (s.eat === undefined) {
          ctx.fillStyle = paper;
          const teeth = 'M362 66 L365 85 L371 66 Z M382 66 L388 85 L391 66 Z';
          ink(teeth,2,true);
          ink(teeth,2);
        }
        break;
      case 'archer':
        ink('M335 26 Q279 72 335 115',4);
        {
          const draw=Mobs.active ? 1+.018*Math.sin(s.now/24) : s.fx ? Math.max(0,1-s.t*12) : s.prepare||0;
          const x=335+39*draw;
          ink(`M384 86 L355 79 L307 72 M384 86 L${365+41*draw} 96 L${x} 72`,5);
          ink(`M335 26 L${x} 72 L335 115`,2);
          if (Mobs.active || s.prepare) ink(`M${x} 72h-85l12 -6m-12 6l12 6`,3);
        }
        break;
      case 'bomb':
        ink('M383 28 Q405 23 395 11 Q390 4 412 10 M416 9 L425 5 M416 13 L422 20 M412 15 L410 24',3);
        break;
      case 'thief':
        ink('M354 42 Q389 49 416 38 L414 58 Q385 64 354 59 Z M414 45 L438 29 L431 48 L446 54 L413 52 Z',2,true);
        ctx.strokeStyle = paper;
        ink('M361 50 L372 54 M383 54 L395 49',3);
        if (Mobs.active) glass(ctx,ink,338,80);
        if (s.fx === '藏起') glass(ctx,ink,338+95*s.t,80-34*Math.sin(Math.PI*s.t));
        break;
    }
    ctx.restore();
  }

  // 时间环从十二点方向缩短，最后几秒闪动。
  function ring(ctx,x,y,r,left,total) {
    ctx.save();
    const warning = Mobs.id === 'bat' ? c.biteWarning : c.flashMs;
    ctx.strokeStyle = Mobs.id === 'bat' && left > warning ? '#242120' : red;
    ctx.lineWidth = 3;
    if (left <= warning && left%c.blinkMs < c.blinkMs/2) ctx.globalAlpha *= .3;
    ctx.beginPath();
    ctx.arc(x,y,r,-Math.PI/2,Math.PI*(2*clamp(left/total)-.5));
    ctx.stroke();
    ctx.restore();
  }

  // 头顶计时与打断反馈不随怪物骨架转动。
  function effects(ctx,s,ink) {
    if (Game.status !== 'playing' || Weapons.stunned) return;
    const x = 330+s.enemyX, a = Mobs.active;
    ctx.save();
    ctx.fillStyle = red;
    ctx.font = 'bold 24px Arial';
    if (s.mob==='archer' && (s.fx==='打断！'||s.fx==='命中')) {
      const hit=s.fx==='命中', u=clamp(s.t/.55);
      const dx=hit ? (s.heroX+104-x)*u : -11*u;
      ctx.save();
      ctx.translate(x-23+dx,72+(hit ? 7*u-38*Math.sin(Math.PI*u) : 48*u*u));
      ctx.rotate(hit ? .5*Math.cos(Math.PI*u) : -.65*Math.sin(Math.PI*u));
      ctx.globalAlpha*=1-clamp((s.t-.6)/.4);
      ink('M-18 0 H60 M-18 0l12 -6 M-18 0l12 6 M53 0l10 -5 M53 0l10 5',3);
      ctx.restore();
    }
    if (s.prepare) ctx.fillText('!',x,31);
    if (s.mob === 'bat') ring(ctx,x,20,12,Mobs.due-s.now,c.biteMs[Game.spec.size]);
    if (a && s.mob === 'thief') {
      ctx.fillText(a.count+'/'+c.streak,x-22,31);
      ring(ctx,x-44,21,12,a.end-s.now,a.duration);
    }
    if (s.fx === '吸血') {
      for (let i=0;i<3;i++) {
        const t = clamp((s.t-.22-i*.07)*2);
        ctx.save();
        ctx.translate(112+s.walk+(264-s.walk)*t,76-50*Math.sin(t*Math.PI)+i*7);
        ink('M0 -9 Q-11 6 0 6 Q10 6 0 -9',2,true);
        ctx.restore();
      }
    }
    if (s.fx === '汪！' || s.fx === '打断！' || s.fx === '碎盾') {
      const t = s.t;
      ctx.globalAlpha = 1-t*t;
      ctx.fillText(s.fx,240,39-29*t);
      if (s.mob === 'thief') glass(ctx,ink,340-(245-s.walk)*t,75-50*Math.sin(t*Math.PI));
      for (let i=0;i<3;i++) {
        ctx.save();
        ctx.translate(x+24+i*38,18+6*Math.sin(t*Math.PI*2+i));
        ctx.rotate(t*3);
        ink('M0 -9 L3 -2 L10 -2 L4 3 L6 10 L0 5 L-7 9 L-4 2 L-10 -3 L-3 -3 Z',2);
        ctx.restore();
      }
      if (s.mob === 'shield') {
        ctx.strokeStyle = red;
        for (let i=0;i<7;i++) {
          ctx.save();
          ctx.translate(x,75);
          ctx.rotate(i*.9);
          ctx.translate(10+55*t,0);
          ink('M0 0 L12 -9 L15 9 Z',2);
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // 炸弹沿弧线飞行，落点向外迸出爆炸线。
  function bomb(ctx,from,to,t) {
    const k = clamp(t);
    ctx.save();
    ctx.translate(from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*k-60*Math.sin(k*Math.PI));
    if (t<=1) {
      ctx.beginPath();
      ctx.arc(0,0,8,0,2*Math.PI);
      ctx.fill();
      ctx.stroke(new Path2D('M1 -8 Q0 -16 10 -13'));
    } else {
      ctx.globalAlpha = clamp(2-t);
      for (let j=0;j<12;j++) {
        ctx.rotate(Math.PI/6);
        ctx.beginPath();
        ctx.moveTo(12,0);
        ctx.lineTo(15+(t-1)*(j%2?35:55),0);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 覆盖层只染空格，箭头和计时环沿行列中线排在棋盘外。
  function drawAim(ctx, cells, targets, active, s) {
    const first = cells[targets[0]].getBoundingClientRect();
    const column = targets[1] - targets[0] === Game.spec.size;
    ctx.globalAlpha = active ? 1 : 1 - s.t;
    ctx.fillStyle = 'rgba(240, 38, 42, .22)';
    for (const i of targets) {
      if (!Skills.open(i)) continue;
      const box = cells[i].getBoundingClientRect();
      ctx.fillRect(box.x + 3, box.y + 3, box.width - 6, box.height - 6);
    }
    if (column) {
      ctx.translate(first.x + first.width / 2, first.top - 7);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(first.left - 7, first.y + first.height / 2);
    }
    ctx.stroke(new Path2D('M-19 0 H0 M-7 -6 L0 0 L-7 6'));
    if (active) ring(ctx, -33, 0, 9, active.end - s.now, active.duration);
  }

  // 棋盘标记使用格子的实际屏幕坐标，不覆盖数字中心。
  function overlay(ctx,s,cells,center,r) {
    const a = Mobs.active, targets = a?.targets || Mobs.effect?.targets;
    if (!targets?.length) return;
    const first = center(cells[targets[0]]);
    const radius = cells[targets[0]].getBoundingClientRect().width/2-4;
    const origin = {x:r.x+r.width*.78,y:r.y+r.height*.55};
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = red;
    ctx.lineWidth = 3;
    if (s.mob === 'bomb') {
      if (a && s.now-a.start < c.flightMs) bomb(ctx,origin,first,(s.now-a.start)/c.flightMs);
      if (!a) bomb(ctx,first,s.fx === '命中' ? first : origin,s.t*2);
    }
    if (s.mob === 'archer') {
      drawAim(ctx, cells, targets, a, s);
      ctx.restore();
      return;
    }
    ctx.translate(first.x,first.y);
    if (a) {
      ring(ctx,0,0,radius,a.end-s.now,a.duration);
      for (let i=0;i<4;i++) {
        ctx.rotate(Math.PI/2);
        ctx.save();
        ctx.translate(-radius,-radius);
        ctx.stroke(sketch('M0 10 L0 0 L10 0',s.now));
        if (s.mob === 'imp') ctx.stroke(new Path2D('M'+radius+' 0 v7'));
        ctx.restore();
      }
      if (s.mob === 'bomb') {
        ctx.translate(radius-3,-radius+4);
        ctx.stroke(new Path2D('M0 -5 Q-5 -12 5 -10 M7 -11 l4 -3 M7 -9 l4 3'));
        ctx.beginPath();
        ctx.arc(0,0,6,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  return { pose,back,front,effects,overlay,bomb };
})();
