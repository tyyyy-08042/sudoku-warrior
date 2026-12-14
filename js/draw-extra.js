// 面具的长角与头部一起伸缩，留出血条位置。
function challengeHorns(ink) {
  ink('M355 48 L340 6 L370 30 M399 30 L425 5 L412 51', 4);
  ink('M351 24 L358 34 M415 22 L409 34', 2);
}

// 眼孔留白，吞食时抬高面具，露出张开的嘴。
function challengeMask(ctx, ink, offset) {
  ctx.save();
  ctx.translate(0, offset);
  ctx.fillStyle = ctx.strokeStyle;
  ink('M350 39 L373 47 L382 36 L389 46 L416 36 L409 59 L399 65 L399 55 L382 61 L360 55 L356 63 Z', 2, true);
  ctx.fillStyle = '#fffdf4';
  ink('M357 46 L374 53 L363 53 Z M404 44 L386 53 L398 52 Z M381 43 L385 49 L381 55 L378 49 Z', 1, true);
  ctx.restore();
}

// 锁链挂在前爪，跟随反击的手臂转动。
function challengeChain(ink) {
  ink('M334 71 C323 68 322 83 330 83 C337 83 338 74 334 71 Z M328 80 L325 89 M326 86 C317 82 314 96 323 98 C330 99 331 88 326 86 Z M322 95 L319 104 M320 101 C311 98 308 112 316 113 C325 115 326 103 320 101 Z', 3);
}

// 第二层画在圆盾外侧，破裂后内盾仍在。
function outerShield(ink) {
  ink('M-28 -18 L0 -30 L28 -18 Q30 16 0 33 Q-31 16 -28 -18 Z', 3);
}

// 反击沿用原挥爪角度，伸手施法时同步记录爪尖位置。
function drawFrontClaw(ctx, s, ink, pivot) {
  const a = Config.anim;
  if (s.cast || s.kindling) SkillArt.anchor(ctx, s, false);
  pivot(358, 92, s.reach || (s.correct ? 0 : -s.swing * (s.final ? Config.finale.clawAngle : a.clawAngle)));
  if (s.cast || Skills.stolen || s.bound || Skills.breaks?.length) SkillArt.anchor(ctx, s, true);
  ink('M386 91 L358 92 L335 72', 6);
  ink('M335 72 L323 70 M335 72 L329 60 M335 72 L339 61', 3);
  if (s.challenge) challengeChain(ink);
}

// 双刀在身体坐标系内交叉，护手和刀柄留在脸部轮廓外。
function challengeBlades(ctx, ink) {
  for (const side of [-1, 1]) {
    ctx.save();
    // 头部只画轮廓，裁掉脸后面的刀身，避免透出。
    ctx.beginPath();
    ctx.rect(290, 0, 190, 150);
    ctx.ellipse(384, 55, 32, 31, 0, 0, Math.PI * 2);
    ctx.clip('evenodd');
    ctx.translate(387, 94);
    ctx.scale(side, 1);
    ctx.rotate(-0.77);
    ctx.fillStyle = '#faf8ef';
    const blade = 'M-28 -4 L48 -4 L48 4 L-18 4 Z';
    ink(blade, 1, true);
    ink(blade, 3);
    ink('M-16 0 L46 0 M49 -10 L49 10', 3);
    ink('M52 0 L76 0', 8);
    ctx.strokeStyle = '#faf8ef';
    ink('M56 -3 L59 3 M63 -3 L66 3 M70 -3 L73 3', 2);
    ctx.restore();
  }
}

// 覆盖层只绘图，鼠标仍由原棋盘、按钮和物品栏处理。
const SkillArt = (() => {
  const c = Config.skills, black = '#242321', paper = '#fffdf4';
  const layer = document.createElement('canvas');
  layer.id = 'effects';
  document.body.append(layer);
  const ctx = layer.getContext('2d');
  const cells = document.getElementById('board').children;
  const keys = document.getElementById('keys').children;
  const slots = document.getElementById('slots').children;
  const board = document.getElementById('board');
  let flying, hand, origin;

  // 采用战斗画布当前变换，跟踪受击与反击中的发射点。
  function anchor(context, s, claw) {
    const p = Config.pull;
    const point = claw ? new DOMPoint(335, 72) : new DOMPoint(p.mouthX, p.mouthY);
    s[claw ? 'hand' : 'mouthPoint'] = point.matrixTransform(context.getTransform());
  }

  // 结算或飞行结束时撤掉残影。
  function clear() {
    if (layer.style.display === 'none') return;
    board.style.translate = '';
    for (const key of keys) key.classList.remove('incoming');
    origin = null;
    layer.style.display = 'none';
    flying?.remove();
    flying = null;
  }

  // 读取屏幕坐标，缩放窗口时仍然对准格子。
  function center(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // 图标随手移动，胜利时从松开的手心弹回原格。
  function carry(p, size) {
    const { item } = Skills.stolen;
    if (!flying) {
      const box = document.createElement('div');
      box.innerHTML = Items.icon(item);
      flying = box.firstChild;
      flying.classList.add('flying');
      flying.style.background = paper;
      flying.style.borderRadius = '50%';
      document.body.append(flying);
    }
    flying.style.width = size + 'px';
    flying.style.left = p.x - size / 2 + 'px';
    flying.style.top = p.y - size / 2 + 'px';
  }

  // 手腕沿棋盘外缘下探，经过数字键后再横向伸进道具栏。
  function steal(s) {
    const el = slots[Skills.stolen.index], slot = center(el);
    const size = el.offsetHeight * .54;
    if (s.returning) {
      const t = s.returning;
      origin ||= hand;
      carry({ x: origin.x + (slot.x - origin.x) * t - c.returnArc * Math.sin(Math.PI * t),
        y: origin.y + (slot.y - origin.y) * t * t - c.returnArc * Math.sin(Math.PI * t) }, size);
      return;
    }
    origin = hand;
    if (s.cast?.id !== 'steal') return carry(hand, size * .68);
    const t = s.phase, edge = board.getBoundingClientRect().right + c.armClearance;
    const grab = Math.max(0, Math.min(1, (t - c.hoverAt) / (c.grabAt - c.hoverAt)));
    const reach = Math.min(1, t / c.hoverAt, (1 - t) / (1 - c.grabAt));
    const extension = reach * reach * (3 - 2 * reach);
    const route = [hand, {x: edge, y: board.getBoundingClientRect().top - 15},
      {x: edge, y: slot.y - c.hoverPx}, {x: slot.x, y: slot.y - c.hoverPx + grab * c.grabPx}];
    const lengths = route.slice(1).map((p, i) => Math.hypot(p.x - route[i].x, p.y - route[i].y));
    let left = extension * lengths.reduce((a, b) => a + b);
    let palm = hand;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y);
    for (let i = 0; i < lengths.length && left > 0; i++) {
      const a = route[i], b = route[i + 1], u = Math.min(1, left / lengths[i]);
      palm = {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u};
      ctx.quadraticCurveTo((a.x + palm.x) / 2 + 8, (a.y + palm.y) / 2 - 9, palm.x, palm.y);
      left -= lengths[i];
    }
    ctx.strokeStyle = black;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#574941';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.translate(palm.x, palm.y);
    const scale = .45 + .55 * extension;
    ctx.scale(scale, scale);
    ctx.fillStyle = black;
    ctx.fill(new Path2D('M-17 -4 Q-13 -23 10 -16 Q25 -8 15 9 Q1 19 -15 9 Z'));
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * (.66 - .34 * grab));
      ctx.translate(i * 5, 3);
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(-11, 19, -2 + grab * 8, 34 - grab * 13);
      ctx.quadraticCurveTo(1, 18, 5, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if (grab === 1) {
      if (!flying) el.animate([{translate:'0 -5px'}, {translate:'2px 2px'}, {translate:'0 0'}], c.joltMs);
      carry(palm, size * (.68 + .32 * extension));
    }
  }

  // Boss 画布左右加宽，常驻技能名按战斗区内沿定位，避开血量数字。
  function title(s, r) {
    const names = Skills.names.map(id => c.names[id]);
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(r.width / 480, r.height / 160);
    ctx.fillStyle = black;
    if (s.titleAge < c.titleMs) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (c.titleMs - s.titleAge) / c.fadeMs);
      ctx.translate(240, 78);
      ctx.rotate(-.045);
      ctx.font = 'bold 27px KaiTi, STKaiti, cursive';
      const label = 'Boss 技能：' + names.join(' · ');
      ctx.strokeStyle = paper;
      ctx.lineWidth = 9;
      ctx.strokeText(label, 0, 0, 435);
      ctx.fillText(label, 0, 0, 435);
      ctx.restore();
    } else {
      ctx.font = 'bold 14px KaiTi, STKaiti, sans-serif';
      const right = board.parentElement.getBoundingClientRect().right;
      ctx.textAlign = 'right';
      ctx.strokeStyle = paper;
      ctx.lineWidth = 4;
      const x = (right - r.x) * 480 / r.width - c.labelInset;
      names.forEach((name, i) => {
        const y = 31 + 17 * i;
        ctx.strokeText(name, x, y);
        ctx.fillText(name, x, y);
      });
    }
    if (s.charging) {
      ctx.translate(276 - c.sceneOffset + s.enemyX * (s.final ? Config.finale : Config.boss).zoom, 47);
      ctx.rotate(-.25);
      ctx.fill(new Path2D('M-4 -15 L5 -16 L2 4 L-2 4 Z M-3 8 L2 7 L3 13 L-3 13 Z'));
    }
    ctx.restore();
  }

  // 只在有技能时刷新覆盖层，与原战斗共用同一帧。
  function draw(s, battle) {
    if (s.titleAge === undefined && !Skills.stolen) return clear();
    const age = s.cast?.id === 'fire' ? s.now - s.cast.start - c.launchMs : -1;
    const shake = s.now / c.shakeMs;
    board.style.translate = age >= 0 && age <= c.sweepMs ?
      Math.sin(shake) * c.shakePx + 'px ' + Math.cos(shake) * c.shakePx + 'px' : '';
    const r = battle.getBoundingClientRect();
    const height = slots[0].getBoundingClientRect().bottom - r.top;
    layer.style.display = 'block';
    layer.style.left = r.x + 'px';
    layer.style.top = r.y + 'px';
    layer.style.width = r.width + 'px';
    if (layer.width !== Math.ceil(r.width * 2) || layer.height !== Math.ceil(height * 2)) {
      layer.width = Math.ceil(r.width * 2);
      layer.height = Math.ceil(height * 2);
    }
    ctx.setTransform(2, 0, 0, 2, -2 * r.x, -2 * r.y);
    ctx.clearRect(r.x, r.y, layer.width / 2, layer.height / 2);
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 战斗画布像素转换成页面坐标。
    const screen = p => ({ x: r.x + p.x * r.width / battle.width, y: r.y + p.y * r.height / battle.height });
    if (s.hand) hand = screen(s.hand);
    ctx.lineCap = 'round';
    if (s.titleAge === undefined) return steal(s);
    title(s, r);
    if (s.chest) drawChains(ctx, s, keys, center, hand, screen(s.chest));
    if (Skills.trails.length || s.kindling) drawFire(ctx, s, cells, center, s.mouthPoint && screen(s.mouthPoint));
    if (Skills.stolen) steal(s);
  }

  return { anchor, clear, draw };
})();
