const GearArt = (() => {
  // 装备使用勇士的局部坐标，底色遮住帽子下的额头线。
  function helmet(ctx, item) {
    if (!item) return;
    ctx.save();
    ctx.fillStyle = '#fffdf4';
    ctx.lineWidth = 3;
    const [leather, , gold] = Config.gear.head;
    const cap = new Path2D(item === leather ?
      'M64 52 Q54 42 62 32 C48 26 74 16 91 23 Q110 24 115 45 Z' :
      'M62 54 C59 11 113 9 116 46 L116 59 L112 60 L111 47 Z');
    ctx.fill(cap);
    ctx.stroke(cap);
    ctx.lineWidth = 2;
    if (item === leather) {
      ctx.stroke(new Path2D('M63 44 Q85 37 113 38 M73 26 Q85 27 87 39 M72 43 L73 48 M79 42 L80 47'));
    } else {
      ctx.stroke(new Path2D('M64 43 L114 36 M86 22 Q98 27 98 38'));
      ctx.fillStyle = ctx.strokeStyle;
      for (const x of [69, 79, 89, 109]) {
        ctx.beginPath();
        ctx.arc(x, 47 - (x - 69) * .14, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      if (item === gold) {
        ctx.fill(new Path2D('M86 23 Q76 7 53 16 Q67 -4 85 7 L82 3 Q97 6 92 22 Z'));
        ctx.stroke(new Path2D('M67 38 L73 30 M72 38 L77 32'));
      }
    }
    ctx.restore();
  }

  // 圆盾压在背后，木板、金属包边与护盾道具分开绘制。
  function shield(ctx, item) {
    if (!item) return;
    ctx.save();
    ctx.translate(59, 81);
    ctx.rotate(.24);
    if (item === Config.gear.shield[0]) ctx.scale(.83, .83);
    ctx.fillStyle = '#fffdf4';
    ctx.lineWidth = 3;
    const rim = new Path2D('M-18 0 C-18 -30 18 -29 18 0 C18 29 -18 30 -18 0 Z');
    ctx.fill(rim);
    ctx.stroke(rim);
    ctx.lineWidth = 1.8;
    if (item.layers === 1) {
      ctx.stroke(new Path2D('M-8 -19 L-8 19 M0 -21 L1 21 M9 -18 L9 18 M-5 -10 Q-2 -4 -5 2 M5 4 L5 14'));
    } else {
      ctx.stroke(new Path2D('M-12 0 C-12 -21 12 -21 12 0 C12 21 -12 22 -12 0 Z M-5 -5 L1 -11 M-6 2 L5 -9'));
      ctx.fillStyle = ctx.strokeStyle;
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        ctx.beginPath();
        ctx.arc(15 * Math.cos(angle), 18.5 * Math.sin(angle), 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 吐剑、手持、插图共用轮廓，火焰线在剑身坐标内轻微摆动。
  function blade(ctx, item, now, ink, mono=false) {
    const [, sharp, fire] = Config.gear.weapon;
    if(item?.power) {
      ctx.save();
      ctx.fillStyle=mono?'#aaa':'#efbb36';
      ctx.fill(new Path2D('M141 65L184 34L206 30L193 47L150 75Z'));
      ctx.restore();
    }
    if (item === sharp) {
      ink('M123 84 L146 69 M135 58 L155 83 M143 66 L202 25 L216 23 L207 34 L148 74', 3);
      ink('M155 63 L203 30', 1.5);
      return;
    }
    ink('M123 84 L146 69 M135 58 L155 83 M141 65 L184 34 L206 30 L193 47 L150 75', 3.5);
    if (item !== fire) return ink('M153 64 L194 37', 2);
    ctx.save();
    ctx.translate(0, Math.sin(now / Config.gear.flameMs));
    ctx.strokeStyle = mono ? '#333' : '#d62e1a';
    ctx.lineWidth = 4;
    ctx.stroke(new Path2D('M151 66 Q162 56 158 45 L167 52 Q178 44 175 33 L183 40 Q197 33 199 22'));
    ctx.strokeStyle = mono ? '#888' : '#ff8715';
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D('M154 68 Q170 64 173 51 L176 54 Q189 46 194 36'));
    ctx.restore();
  }

  // 把身体局部的装备居中缩放到方形画布。
  function icon(canvas, slot, item) {
    const ctx = canvas.getContext('2d');
    const [x, y, width] = { head: [87, 32, 76], weapon: [168, 54, 106], shield: [59, 81, 53] }[slot];
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(canvas.width / width, canvas.width / width);
    ctx.translate(-x, -y);
    ctx.strokeStyle = '#1c1b18';
    ctx.lineCap = ctx.lineJoin = 'round';
    if (slot === 'head') helmet(ctx, item);
    if (slot === 'shield') shield(ctx, item);
    if (slot === 'weapon') blade(ctx, item, 0, (path, size) => {
      ctx.lineWidth = size;
      ctx.stroke(new Path2D(path));
    });
    ctx.restore();
  }

  // 开局或换装时更新三个小图标和悬停说明。
  function refresh() {
    const row = document.getElementById('gear');
    row.replaceChildren();
    Gear.slots.forEach(slot => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const item = Game.gear[slot];
      Tips.set(canvas,item?.name,item && Gear.effect(item),Gear.detail(item));
      if (item) icon(canvas, slot, item);
      else canvas.className = 'empty';
      row.append(canvas);
    });
  }

  // 暴击文字用纸色描边，避开血条并随命中轻颤。
  function criticalText(ctx, s) {
    const c = Config.crit;
    ctx.save();
    ctx.font = 'bold ' + ((c.fontPx+Math.min(12,s.amount))*(s.electric?1.2:1)) + 'px Arial';
    ctx.strokeStyle = '#fffdf4';
    ctx.lineWidth = 4;
    const x = 257 + Math.sin(s.now / 12) * c.jitterPx;
    const y = 51 - s.damage * Config.anim.risePx + Math.cos(s.now / 9) * c.jitterPx;
    ctx.strokeText('暴击！-' + s.amount, x, y);
    ctx.fillText('暴击！-' + s.amount, x, y);
    ctx.restore();
  }

  // 勇士先屈膝，再绕髋部向左躺下。
  function hero(ctx, s, ink, pivot, phase, mouthX, mouthY, red) {
    const a = Config.anim, p = Config.pull;
    if (s.swallow === 1) return;
    const knee = Math.min(1, s.death / a.kneelPart);
    const fall = Math.max(0, (s.death - a.kneelPart) / (1 - a.kneelPart));
    ctx.save();
    ctx.translate(0, -(s.jump || 0));
    if (s.red && !s.correct) ctx.strokeStyle = ctx.fillStyle = red;
    // 围绕嘴巴缩放，勇士的中心同时向嘴巴靠拢。
    ctx.translate(mouthX, mouthY);
    ctx.scale(1 - s.swallow, 1 - s.swallow);
    ctx.translate(-mouthX, -mouthY);
    ctx.translate(s.heroX - fall * a.fallSlidePx, knee * a.kneelPx * (1 - fall));
    if (s.brace) {
      ctx.save();
      ctx.globalAlpha = 0.55 * s.brace;
      ctx.translate(-p.trailPx * ((s.now / p.flowMs) % 1), 0);
      ink('M34 120 L55 120 M43 125 L61 125 M87 123 L118 122 M95 128 L110 127', 2);
      ctx.restore();
    }
    // 屈膝时小腿折向身后，倒地时双脚沿地面滑开。
    const leg = (standing, bent, lying) => Math.round(
      standing * (1 - knee) + bent * (knee - fall) + lying * fall);
    const ground = Math.round(122 - knee * a.kneelPx * (1 - fall));
    const body=s.story||{};
    if(!body.shadow) WitchArt.pen(ctx).oval(86,ground,39,3,'#211f1b25',null);
    const lx=leg(69,91,101),ly=leg(110,106,110);
    ink(`M80 98 L${lx} ${ly}`,5);
    if(body.foot) {
      ink(`M${lx} ${ly}L${leg(67,65,136)} ${ground}`,3);
      WitchArt.wrap(ctx,lx,ly,.7);
    } else ink(`M${lx} ${ly}L${leg(57,65,136)} ${ground}`,5);
    ink(`M80 98 L${leg(108, 105, 108)} ${leg(100, 89, 95)}
      L${leg(120, 113, 125)} ${ground}`, 5);
    const struggle = Math.sin(s.now * 2 * Math.PI / p.struggleMs) *
      (s.urgent ? p.urgentShake : p.shake);
    pivot(80, 98, -s.brace * (p.lean + struggle) - (s.recoil||0) - fall * Math.PI / 2 - (s.correct ? 0 : s.lean));
    ctx.translate(0, Math.sin(phase) * a.breathPx * (1 - s.death));
    if (s.bound && !s.binding) ctx.translate(Config.skills.strugglePx * Math.sin(s.now / Config.skills.shakeMs), 0);
    if (s.bound || Skills.breaks?.length) s.chest = new DOMPoint(85, 85).matrixTransform(ctx.getTransform());
    ctx.save();
    if(body.hand) {ctx.translate(64,84);ctx.rotate(-.7);ctx.scale(.66,1);ctx.translate(-59,-81);}
    shield(ctx, s.gear?.shield);
    ctx.restore();
    ctx.save();
    if(s.glance)pivot(88,76,s.glance*.55);
    ink('M71 49 Q52 33 34 45 Q48 41 65 55 M65 52 Q46 51 39 66 L70 56', 2, true);
    ink('M113 53 C113 22 67 22 67 53 C67 84 113 84 113 53 Z M68 51 L111 44');
    ctx.save();
    if (s.story?.sanity <= Config.story.dark) ctx.strokeStyle = red;
    if (s.mob==='bomb' && Game.spec.soot) {
      ctx.save();
      ctx.strokeStyle='#261e19b8';
      ink('M74 57l9 -3 M76 62l15 -5 M81 65l7 -2 M94 67l9 -4',4);
      ctx.restore();
    }
    ink('M98 54 L99 59 M107 53 L108 57', 5);
    ctx.restore();
    ctx.restore();
    ink(body.hand?'M88 77L80 98M85 82L74 86':'M88 77 L80 98 M85 82 L60 92 L50 82',5);
    if(body.hand) WitchArt.wrap(ctx,74,86,.8);
    ctx.save();
    if(s.glance)pivot(88,76,s.glance*.55);
    helmet(ctx, s.gear?.head);
    if(body.eye) WitchArt.patch(ctx,98,56,.84);
    ctx.restore();
    if (s.story) StoryArt.hero(ctx,s);
    // 魔王反击时双角也会逼近，勇士提前竖剑格挡。
    const distance = s.heroX - (s.final ? Math.min(0, s.enemyX) : 0);
    const guard = s.brace * Math.min(1, Math.max(0, (distance - 72) / 100));
    pivot(85, 82, (s.lift ? -.18*s.lift : s.raise ? -.31 : 0) + fall * a.dropArmAngle + guard * 0.55);
    ink('M85 82 L107 89 L135 76', 5);
    // 靠近怪物时将剑竖起，避免剑尖穿过怪物。
    pivot(135, 76, -(s.lift || 0)*.74 - guard * 1.38 + (s.correct ? s.swing * a.swordAngle * (s.bound ? Config.skills.swingScale : 1) : 0) + fall * a.dropSwordAngle);
    if (s.magic?.id === 'blade') MagicArt.blade(ctx, s.magic.t);
    else {
      if (s.story && Game.spec.enchanted) {
        ctx.shadowColor = '#ff9700';
        ctx.shadowBlur = 14;
      }
      if (s.combo || s.raise) WeaponArt.flame(ctx,s);
      blade(ctx, s.gear?.weapon, s.now, ink);
      if (s.electric) CriticalArt.blade(ctx,s);
      if (s.raise) WeaponArt.connect(ctx,s.gear?.weapon===Config.gear.weapon[1]);
    }
    if (!s.magic && !s.death && !guard) ink('M197 16 L201 7 M214 22 L224 16 M216 35 L226 37', 2);
    ctx.restore();
  }

  return { helmet, shield, hero, blade, refresh, icon, criticalText };
})();
