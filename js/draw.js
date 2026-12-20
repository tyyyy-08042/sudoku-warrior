// 按固定时间片缓存每个坐标的偏移，避免逐帧闪烁。
const sketch = (() => {
  let last = -1;
  const paths = new Map();
  // 路径只用绝对坐标和贝塞尔曲线，每个数字均为端点或控制点。
  return function sketch(path, now) {
    const slice = Math.floor(now / Config.anim.jitterMs);
    if (slice !== last) {
      paths.clear();
      last = slice;
    }
    if (!paths.has(path)) {
      const line = path.replace(/-?\d+/g, n => Number(n) + (Math.random() * 2 - 1) * Config.anim.jitterPx);
      paths.set(path, new Path2D(line));
    }
    return paths.get(path);
  };
})();

// 以 480×160 为逻辑画布，地面上方留出血条空间。
function drawBattle(canvas, s) {
  const ctx = canvas.getContext('2d');
  const a = Config.anim, p = Config.pull;
  const black = '#1c1b18', red = '#cd3333';
  const phase = s.now * Math.PI * 2 / a.breathMs;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 480, 160);
  ctx.translate(s.dx, s.dy + (s.bar ? 22 : 8) + (s.final ? Config.finale.groundOffset : 0));
  const boss = s.final ? Config.finale : Config.boss;
  const scaleEnemy = s.boss ? boss.scale : 1;
  const breath = Math.cos(phase) * a.breathPx;
  const mouthX = 390 + (p.mouthX - 390) * scaleEnemy;
  const mouthY = p.groundY + (p.mouthY + breath - p.groundY) * scaleEnemy;
  if (s.boss) {
    // 技能关的镜头左移，保持技能落点坐标不变。
    if (!s.challenge) ctx.translate(-Config.skills.sceneOffset, 0);
    // 镜头以地面中心为基准拉远，给王冠和血条留白。
    ctx.translate(240, p.groundY);
    ctx.scale(boss.zoom, boss.zoom);
    ctx.translate(-240, -p.groundY);
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = black;

  // 同一笔画在本时间片内保持原样。
  function ink(path, width = 4, fill = false) {
    ctx.lineWidth = width;
    const shape = sketch(path, s.now);
    if (fill) ctx.fill(shape);
    else ctx.stroke(shape);
  }

  // 绕关节转动局部图形。
  function pivot(x, y, angle) {
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
  }

  // 沿弧线移动短笔画，末端聚拢到嘴边。用固定路径保留手绘抖动节奏。
  function wind() {
    const count = s.urgent ? p.urgentLines : p.lines;
    const x = s.heroX + 113;
    const span = mouthX + s.enemyX - x;
    ctx.save();
    ctx.globalAlpha = 0.28 * s.brace;
    for (let i = 0; i < count; i++) {
      const t = (s.now / p.flowMs + i * 0.618) % 1;
      const h = (i / (count - 1) - 0.5) * 92;
      ctx.save();
      ctx.translate(x + span * t, mouthY + h * (1 - t * t));
      ctx.scale(span / 240, 1);
      ctx.rotate(Math.atan2(-2 * h * t, 240));
      ctx.globalAlpha *= Math.sin(Math.PI * t);
      ink(h < 0 ? 'M-24 1 Q0 -2 24 1' : 'M-24 -1 Q0 2 24 -1', 2);
      ctx.restore();
    }
    ctx.restore();
  }

  const hero = () => GearArt.hero(ctx, s, ink, pivot, phase, mouthX, mouthY, red);

  // 两种表情共用角和尖冠，随头部一起运动。
  function horns() {
    if (s.challenge) return challengeHorns(ink);
    if (!s.boss) {
      ink('M355 50 Q338 42 342 20 Q351 36 366 35 M401 35 Q418 35 425 18 Q429 42 412 51');
      return;
    }
    if (s.final) {
      ink('M356 51 Q320 45 327 12 Q338 34 361 34 M403 34 Q428 31 439 9 Q444 43 411 51');
      ink('M364 31 L359 10 L374 19 L383 3 L393 19 L407 9 L402 32 Q382 23 364 31 Z', 3);
      ink('M378 21 L383 13 L388 21 L383 26 Z', 1, true);
      return;
    }
    ink('M355 50 Q326 46 332 13 Q339 33 364 34 M403 34 Q426 34 433 13 Q439 45 412 50', 4);
    ink('M365 31 L361 12 L374 21 L383 6 L392 21 L405 12 L401 31 Q383 23 365 31 Z', 3);
    ink('M380 22 L383 17 L386 22 L383 25 Z', 1, true);
  }

  // 眼周放射线跟随两种表情移动。
  function glare(offset) {
    if (s.challenge) return challengeMask(ctx, ink, offset);
    if (!s.final) return;
    ctx.save();
    ctx.translate(0, offset);
    ink('M357 47 L372 54 L365 54 Z M395 45 L380 54 L389 53 Z', 1, true);
    ink('M351 45 L343 41 M350 51 L340 52 M360 43 L357 38 M369 47 L368 41 M385 46 L388 39 M397 43 L402 37 M400 49 L408 48', 2);
    ctx.restore();
  }

  // 单独拉伸头部，嘴沿保持在眼睛下方。
  function eatingHead() {
    const gape = s.mouth / p.gape;
    const paper = '#fffdf4';
    ctx.save();
    ctx.translate(383, 55);
    const stretch = s.boss ? Config.boss.headStretch : p.headStretch;
    ctx.scale(1 + p.headStretch * gape, 1 + stretch * gape - p.squash * s.cheek);
    ctx.translate(-383, -55);
    if (!s.merchant) horns();
    const bulge = Math.round(p.cheekPx * s.cheek);
    const face = `M353 55 C354 16 416 17 414 57 C${422 + bulge} 94 ${342 - bulge} 94 353 55 Z`;
    ctx.fillStyle = paper;
    ink(face, 1, true);
    ink(face, s.boss ? 4 : 3);
    if (!s.merchant) {
      ink('M358 40 L371 46 M394 38 L381 46', 3);
      glare(-8);
    }
    ctx.restore();
    if (s.mouth <= 0.03) {
      ink('M360 64 Q376 68 394 62', 3);
      return;
    }
    ctx.save();
    ctx.translate(p.mouthX, p.mouthY);
    ctx.scale(1 + (p.gape - 1) * gape, s.mouth);
    drawFangs(ctx,s,ink,black,red,paper);
    ctx.restore();
  }

  // 按每次合嘴的时间发射碎片，落地后停住。
  function debris() {
    const cycle = (p.chew - p.close) / p.chews;
    for (let i = 0; i < p.chews; i++) {
      const age = s.eat - p.close - (i + p.crumbStart) * cycle;
      if (age < 0) continue;
      for (let j = 0; j < p.crumbs; j++) {
        const k = j % p.crumbRange.length;
        const t = Math.min(1, age / p.crumbFlight);
        const side = j === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(mouthX + side * (p.crumbOffset + (p.crumbRange[k] + i * p.crumbSpread) * t),
          mouthY + (p.groundY - mouthY) * t - 4 * p.crumbLift[k] * t * (1 - t));
        ctx.rotate((i + j + p.crumbSpin) * t);
        ink('M-3 0 L3 0', 2);
        ctx.restore();
      }
    }
    const age = s.eat - p.chew - p.spitOpen / 2;
    if (age < 0) return;
    const t = Math.min(1, age / p.swordFlight);
    ctx.save();
    // 从张嘴中点出剑，剑尖始终向左，剑柄也随轨迹离开脸部。
    const y = p.groundY + (p.mouthY - p.groundY) * scaleEnemy;
    ctx.translate(mouthX + (p.swordX - mouthX) * t,
      y + (p.swordY - y) * t - 4 * p.swordLift * t * (1 - t));
    ctx.rotate(p.swordAngle);
    const scale = p.swordScale * Math.min(1, t * 2);
    ctx.scale(scale, scale);
    ctx.translate(-165, -57);
    GearArt.blade(ctx, s.gear?.weapon, s.now, ink);
    ctx.restore();
  }

  // 怪物前爪从上向下扫过，受击时向后仰。
  function enemy() {
    ctx.save();
    if (s.white) {
      ctx.filter='brightness(12) drop-shadow(0 0 3px #b84b23)';
      // 旧版 Safari 没有画布滤镜，用白线加红色描影代替。
      if (!ctx.filter || ctx.filter==='none') {
        ctx.strokeStyle=ctx.fillStyle='#fff';
        ctx.shadowColor='#b84b23';
        ctx.shadowBlur=6;
      }
    }
    ctx.globalAlpha = 1 - s.defeat * s.defeat;
    if (s.red && s.correct) ctx.strokeStyle = ctx.fillStyle = red;
    ctx.translate(s.enemyX - a.enemyInsetPx * s.defeat, s.hop + (s.hover || 0));
    ctx.translate(390, p.groundY);
    ctx.scale(scaleEnemy, scaleEnemy);
    ctx.translate(-390, -p.groundY);
    pivot(390, 102, s.defeat * Math.PI / 2 + (s.correct ? s.lean : 0));
    if (s.witch) {
      if(Game.spec.pack) CampArt.pack(ctx,s); else if(Game.spec.queen) Queen.draw(ctx,s); else WitchArt.enemy(ctx,s);
      ctx.restore();
      return;
    }
    ink('M390 102 L365 103 L351 122 M390 102 L413 106 L425 122', 6);
    if (s.tilt) pivot(390, 102, s.tilt);
    ctx.translate(0, breath);
    if (s.final) {
      ink('M369 82 Q359 104 329 116 L346 115 L341 122 Q381 109 400 118 L420 112 L451 121 Q422 102 408 78 Z', 3);
      ink('M366 94 Q361 104 350 110 M410 93 L425 109 M402 97 L410 109', 2);
    }
    if (s.mob) MobArt.back(ctx,s,ink);
    if (s.challenge) challengeBlades(ctx, ink);
    if (s.merchant) ShopArt.cloak(ctx,ink);
    else if (s.eat === undefined) normalHead();
    if (s.mob==='archer') ink('M384 86 L390 102',6);
    else ink('M384 86 L390 102 M386 91 L414 87 L432 69', 6);
    if (s.mob!=='archer') ink('M432 69 L429 57 M432 69 L439 57 M432 69 L444 65', 3);
    if (s.boss && !s.merchant) {
      ink('M362 92 L358 80 L371 84 L383 96 Z M394 91 L406 80 L419 77 L415 94 Z', 3, true);
    }
    ctx.save();
    if (s.mob!=='archer' && (!s.claw || s.cast)) drawFrontClaw(ctx, s, ink, pivot);
    ctx.restore();
    if (s.mob) MobArt.front(ctx,s,ink);
    if (s.eat !== undefined) eatingHead();
    ctx.restore();
  }

  // 日常吸气、战斗和倒地仍用原来的脸。
  function normalHead() {
    if(s.final && s.story && Game.spec.room?.phase===3){
      ink('M353 55 C354 16 416 17 414 57 C414 95 351 93 353 55 Z',4);
      ink('M354 42L411 36M353 50L413 43L442 31L433 44L449 51L414 50',3);
      ink('M368 55V59M385 55V59M365 70Q378 77 391 68',4);
      return;
    }
    horns();
    const face = 'M353 55 C354 16 416 17 414 57 C414 95 351 93 353 55 Z';
    if (s.mob === 'bomb' || s.mob === 'bat') {
      ctx.save();
      ctx.fillStyle = '#fffdf4';
      ink(face,1,true);
      ctx.restore();
    }
    ink(face, s.boss ? 5 : 4);
    if (s.flight !== undefined) ink('M364 45 L365 49 M385 43 L386 47', 5);
    else ink('M360 48 L372 54 M393 46 L380 54', 3);
    glare(0);
    if (s.mouth > 0.03) {
      ctx.save();
      ctx.translate(p.mouthX, p.mouthY);
      ctx.scale(0.68 + s.mouth * 0.32, s.mouth);
      ink('M-20 0 C-20 -15 20 -16 20 0 C20 18 -20 18 -20 0 Z', 1, true);
      ctx.fillStyle = '#fffdf4';
      ink('M-13 -7 L-9 1 L-5 -9 M5 -9 L10 0 L14 -7', 1, true);
      ctx.restore();
    } else ink('M361 64 Q376 69 393 61 M366 66 L370 74 L374 67 M382 66 L387 73 L390 63', 3);
  }

  // 嗝泡向左上飘，文字随泡一起淡出。
  function burp() {
    ctx.save();
    ctx.translate(mouthX - 25 * scaleEnemy - 30 * s.bubble, mouthY - 6 - 36 * s.bubble);
    ctx.globalAlpha = Math.sin(s.bubble * Math.PI);
    ctx.font = 'bold ' + (Config.phone.matches ? Math.max(21,p.burpFontPx) : p.burpFontPx) + 'px ' + Config.handFont + ', cursive';
    ctx.textAlign = 'right';
    ctx.fillText('嗝~', -p.burpGap, p.burpBaseline);
    ctx.scale(p.bubbleScale, p.bubbleScale);
    ink('M-8 0 C-8 -11 9 -10 8 0 C8 10 -8 11 -8 0 Z M-4 -2 L-2 -4 M10 8 L14 12', 2);
    ctx.restore();
  }

  // 用同一条手绘轮廓裁切红色填充，数字即时显示实际余量。
  function health() {
    const { total, displayed, remaining } = s.bar;
    ctx.save();
    ctx.translate(s.enemyX, s.boss ? boss.barY + (s.final ? s.hop : 0) : s.hop);
    ctx.globalAlpha = 1 - s.defeat;
    const border = 'M301 -11 Q355 -13 408 -11 L408 1 Q355 2 301 1 Z';
    ctx.save();
    ctx.clip(sketch(border, s.now));
    ctx.fillStyle = red;
    if (displayed > 0) ctx.fillRect(299, -15, 2 + 107 * displayed / total, 20);
    ctx.restore();
    ink(border, 2.5);
    ctx.font = 'bold 17px Arial';
    ctx.fillText(Number(remaining.toFixed(2)) + '/' + total, 415, 1);
    ctx.restore();
  }

  if (s.story) StoryArt.background(ctx,s,ink);
  ink('M24 124 Q79 121 159 124 M39 129 L60 128 M312 124 Q384 122 455 124 M426 129 L444 129', 2);
  if (s.brace) wind();
  if (s.flight !== undefined) {
    enemy();
    MagicArt.fly(ctx, s, hero);
  } else {
    if (s.story) Princess.companions(ctx,s);
    if (s.correct) { enemy(); hero(); }
    else { hero(); enemy(); }
  }
  if (s.magic) MagicArt.effects(ctx, s);
  if (s.claw) Princess.claw(ctx,s);
  if (s.eat !== undefined) debris();
  if (s.bubble > 0) burp();
  if (s.arc > 0) {
    ctx.save();
    ctx.globalAlpha = s.arc;
    if (!s.correct) ctx.translate(s.arcX, 0);
    if (s.correct) ink(s.critical ? 'M319 4 Q435 58 332 130 Q397 61 319 4' : 'M330 9 Q417 60 341 129 Q405 61 330 9', 1, true);
    else ink('M147 31 Q86 58 143 104 M159 35 Q99 62 155 108 M171 39 Q111 66 167 112', 3);
    ctx.restore();
  }
  // 圆盾随勇士移动，爪击命中后沿圆周散开。
  if (canvas.id==='battle' && !s.shield) Tips.shield(ctx,false);
  if (s.shield || s.fragments < 1) {
    ctx.save();
    ctx.translate(s.heroX + 122, 83 - (s.jump || 0));
    if (canvas.id==='battle' && s.shield) Tips.shield(ctx,true);
    // 铁盾叠加事件护盾时也画出第三层。
    ctx.save();
    for (let layer = 1; layer < s.shield; layer++) {
      outerShield(ink);
      ctx.scale(a.shieldScale, a.shieldScale);
    }
    ctx.restore();
    if (s.shield) {
      const rim = 'M-21 0 C-21 -28 21 -28 21 0 C21 28 -21 28 -21 0 Z';
      ctx.fillStyle = '#fffdf4';
      ink(rim, 1, true);
      ink(rim, 3);
      ink('M-16 0 C-16 -21 16 -21 16 0 C16 21 -16 21 -16 0 Z M0 -10 L7 0 L0 10 L-7 0 Z', 2);
    }
    if (s.fragments < 1) {
      ctx.globalAlpha = 1 - s.fragments;
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.save();
        ctx.translate(17 + (35 + i * 3) * s.fragments, 0);
        ctx.rotate(i * s.fragments);
        ink('M0 -7 L3 1 L-2 7', 3);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  if (s.story) Princess.bubble(ctx,s,12+s.walk);
  if (s.story && s.boss && !s.witch && !s.merchant) StoryArt.speech(ctx,s);
  if (s.bar && !(s.witch && Game.spec.pack) && s.flight === undefined && (!s.boss || s.eat === undefined)) health();
  if(s.witch && Game.spec.queen) Queen.overlay(ctx,s,ink);
  if (s.mob) MobArt.effects(ctx,s,ink);
  if (s.bar && s.walk!==undefined) WeaponArt.overlay(ctx,s);
  if (s.electric) CriticalArt.paint(ctx,s);
  if (s.chord) Resonance.draw(ctx,s.chord);
  if (s.damage !== undefined) {
    ctx.fillStyle = red;
    ctx.globalAlpha = 1 - s.damage;
    ctx.font = 'bold '+((22+Math.min(14,s.amount*2))*(s.electric?1.24:1))+'px Arial';
    if (s.critical) GearArt.criticalText(ctx, s);
    else ctx.fillText(s.amount ? '-' + Number(s.amount.toFixed(2)) : '铛', 305, 51 - s.damage * a.risePx);
    ctx.globalAlpha = 1;
  }
}

// 战斗与失控结局共用嘴部裁剪、舌头和两排尖牙。
function drawFangs(ctx,s,ink,black,red,paper) {
  const p = Config.pull;
  const lip = 'M-20 0 C-20 -18 20 -18 20 0 C20 18 -20 18 -20 0 Z';
  ctx.fillStyle = s.final ? black : p.mouthColor;
  ink(lip, 1, true);
  ink(lip, 1.6);
  ctx.clip(sketch(lip, s.now));
  ctx.fillStyle = s.final ? black : red;
  ink('M-15 13 Q-10 1 0 5 Q11 0 15 14 Z', 1, true);
  ink('M0 5 L-1 8', 1);
  ctx.fillStyle = paper;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    for (let i = 0; i < p.teeth; i++) {
      const x = (i + 0.5) * 36 / p.teeth - 18;
      ctx.save();
      ctx.translate(x, -x * x / 48);
      ctx.scale(5 / p.teeth, 1);
      ink('M-4 16 L0 6 L4 16 Z', 1, true);
      ctx.restore();
    }
    ctx.restore();
  }
}
