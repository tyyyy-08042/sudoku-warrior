// 链环沿曲线切线交替侧转，浅色高光把相邻铁环分开。
function drawChains(ctx, s, keys, center, hand, chest) {
  const c = Config.skills;
  const cast = s.cast?.id === 'chain' ? s.cast : null;
  const phase = cast ? s.phase : 1;
  const flight = Math.min(1, phase / c.wrapAt);
  const wrap = Math.max(0, (phase - c.wrapAt) / (1 - c.wrapAt));
  const wave = s.now / c.shakeMs;

  // 用双笔画出带亮边的扁铁环。
  function link(x, y, angle, i) {
    ctx.beginPath();
    ctx.ellipse(x, y, 6, i % 2 ? 2 : 3.7, angle + .08 * Math.sin(i), 0, Math.PI * 2);
    ctx.strokeStyle = '#242321';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#bbb6a9';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 出手时先共用一段，再分叉；收紧后只保留手到胸口的一段。
  function strand(a, b, progress, bend) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const n = Math.ceil((Math.hypot(dx, dy) + Math.abs(bend)) / c.linkPx);
    for (let i = 0; i < n * progress; i++) {
      const t = i / n;
      link(a.x + t * dx, a.y + t * dy + bend * Math.sin(Math.PI * t),
        Math.atan2(dy + Math.PI * bend * Math.cos(Math.PI * t), dx), i);
    }
  }

  // 绕住数字按钮，最后扣上带钥匙孔的小锁。
  function button(el, t) {
    const p = center(el), r = Math.min(el.offsetWidth, el.offsetHeight) * .44;
    const n = Math.ceil(2 * Math.PI * r / c.linkPx);
    for (let i = 0; i < n * t; i++) {
      const a = i * Math.PI * 2 / n;
      link(p.x + r * Math.cos(a), p.y + r * Math.sin(a), a + Math.PI / 2, i);
    }
    if (t < 1) return;
    ctx.save();
    ctx.translate(p.x + r * .66, p.y + r * .62);
    ctx.rotate(-.15);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#211e19';
    ctx.stroke(new Path2D('M-5 0 V-5 C-5 -13 5 -13 5 -5 V0'));
    const lock = new Path2D('M-8 -2 L8 -3 L8 9 L-8 8 Z');
    ctx.fillStyle = '#dcb86f';
    ctx.fill(lock);
    ctx.stroke(lock);
    ctx.stroke(new Path2D('M0 1 L0 5'));
    ctx.restore();
  }

  // 断环弹开后加速下落。
  function scatter(p, t, ground) {
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    for (let i = 0; i < c.fragments; i++) {
      const side = i / (c.fragments - 1) - .5;
      link(p.x + side * (35 + t * 60), p.y + ground * t * t - Math.sin(t * Math.PI) * (8 + i % 3 * 7),
        i + side * t * 12, i);
    }
    ctx.restore();
  }

  const split = { x: hand.x - 35, y: hand.y + 6 };
  const whipping = flight < 1;
  const old = Skills.locks.size > (cast?.targets.length || 0);
  const swing = s.correct ? s.swing : 0;
  if (cast) strand(hand, split, Math.min(1, flight * 4), -8 * (1 - flight));
  const progress = Math.max(0, (flight - .25) / .75);
  for (const [d, end] of Skills.locks) {
    const el = keys[d - 1], fresh = cast?.targets.includes(d);
    const age = s.now - end + c.chainMs - c.castMs;
    const impact = !fresh && el.classList.contains('incoming');
    el.classList.toggle('incoming', !!fresh);
    if (impact && age >= 0 && age < c.joltMs) {
      el.animate([{translate:'-3px'}, {translate:'3px'}, {translate:'0px'}], c.joltMs - age);
    }
    if (fresh) {
      strand(split, center(el), progress, 55 * Math.sin(phase * 6));
    }
    button(el, fresh ? wrap : 1);
  }
  if (Skills.locks.size) {
    const bend = swing * 10 * Math.sin(wave);
    if (whipping) strand(split, chest, progress, -45 * (1 - progress));
    if (!whipping || old) strand(hand, chest, 1, bend);
    for (let j = 0; j < c.wraps; j++) {
      for (let i = 0; i < 6 * (old ? 1 : wrap); i++) {
        const x = (i - 2.5) * 9, slope = j % 2 ? -.22 : .18;
        link(chest.x + x, chest.y + (j - 1) * 6 + slope * x + bend * .35, slope, i);
      }
    }
  }
  for (const b of Skills.breaks) {
    const t = (s.now - b.end) / c.snapMs;
    scatter(center(keys[b.key - 1]), t, 32);
    if (!Skills.locks.size && b === Skills.breaks.at(-1)) scatter(chest, t, 34);
  }
}
