// 每段用相邻目标决定切线，轨迹与火柱共用同一插值。
function drawFire(ctx, s, cells, center, mouth) {
  const c = Config.skills, time = s.now / c.flickerMs;
  const red = '#d8361f', orange = '#f07a2a', hot = '#fffce4';
  const clamp = t => Math.min(1, Math.max(0, t));

  // 灰烟沿弯曲细线升起。
  function smoke(p, t) {
    ctx.save();
    ctx.translate(p.x + 5 * Math.sin(t * 6), p.y - 36 * t);
    ctx.globalAlpha *= .55 * (1 - t);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#716961';
    ctx.stroke(new Path2D('M0 0 C-9 -9 10 -10 2 -21'));
    ctx.restore();
  }

  // 用循环相位代替持续创建粒子。
  function sparks(p, count, radius) {
    for (let i = 0; i < count; i++) {
      const t = (s.now / c.sparkMs + i * .618) % 1, a = i * 2.4;
      const x = Math.cos(a) * radius, y = (Math.sin(a) - .45) * radius;
      ctx.save();
      ctx.translate(p.x + t * x, p.y + t * y + radius * t * t * .5);
      ctx.rotate(a);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = i % 2 ? orange : red;
      ctx.fillRect(0, 0, i % 3 ? 6 : 2, 2);
      ctx.restore();
    }
  }

  // 从外到内叠画卷曲的火苗。
  function blaze(p, scale) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    for (let i = 0; i < c.tongues; i++) {
      ctx.save();
      ctx.rotate((i / (c.tongues - 1) - .5) * 3 + .25 * Math.sin(time + i));
      const h = 24 + 9 * Math.sin(time * 1.5 + i * 4);
      ctx.beginPath();
      ctx.moveTo(-9, 4);
      ctx.bezierCurveTo(-18, -11, 5, -17, -4, -h);
      ctx.quadraticCurveTo(22, -9, 7, 6);
      ctx.closePath();
      ctx.strokeStyle = '#241815';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = i % 2 ? orange : red;
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = hot;
    ctx.fill(new Path2D('M-9 3 Q-12 -5 0 -16 L1 -7 L9 -11 Q13 8 -9 3'));
    ctx.restore();
  }

  // 多层火舌沿喷射方向错位翻滚，内芯贯穿整条火柱。
  function jet(p, t) {
    const dx = p.x - mouth.x, dy = p.y - mouth.y;
    const length = Math.hypot(dx, dy) * t;
    ctx.save();
    ctx.translate(mouth.x, mouth.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.scale(1, Math.sqrt(t));
    for (const [color, width] of [['#211915', 18], [red, 15], [orange, 11], [hot, 5]]) {
      ctx.beginPath();
      for (const side of [1, -1]) {
        for (let j = 0; j <= c.tongues; j++) {
          const u = side === 1 ? j / c.tongues : 1 - j / c.tongues;
          const a = u * 16 - time + side;
          const x = length * u, y = side * width * (1 - .35 * u + .19 * Math.sin(a));
          ctx.lineTo(x, y);
          if (j < c.tongues && width > 5) {
            const d = length / c.tongues;
            const base = side > 0 ? x : x - d;
            const tip = base + d * (.72 + .26 * Math.cos(a));
            if (side < 0) ctx.lineTo(base + d * .3, y * .94);
            ctx.quadraticCurveTo(base + d * .5, y * 1.2, tip, y * 1.65);
            if (side > 0) ctx.lineTo(base + d * .3, y * .94);
          }
        }
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  // 焦边向中心收缩，裂纹和余烬随纸面一起消失。
  function burn(i, left) {
    const r = cells[i].getBoundingClientRect(), p = center(cells[i]);
    const age = (s.mob ? Config.mobs.burnMs : c.fireMs) - left;
    if (age < c.igniteMs) return blaze(p, r.width / 76);
    const k = clamp(left / c.repairMs);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(k * (r.width - 2) / 40, k * (r.height - 2) / 40);
    const g = ctx.createRadialGradient(-5, 4, 2, 0, 0, 23);
    g.addColorStop(0, '#69412c');
    g.addColorStop(1, '#171311');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let j = 0; j < 4; j++) {
      for (let x = -20; x < 20; x += 4) ctx.lineTo(x, -19 + Math.sin(i + x * 4 + j));
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.strokeStyle = '#100b09';
    ctx.lineWidth = 1.4;
    ctx.stroke(new Path2D('M-18 -16 L-11 -10 L-13 -5 L-8 0 M-11 -10 L-6 -13 M18 13 L10 8 L13 3 L8 -3 M10 8 L6 13 M-18 12 L-10 8'));
    for (const x of [-14, 12, 16]) {
      ctx.fillStyle = 'rgba(240,65,24,' + (.6 + .35 * Math.sin(age / c.smokeMs * 5 + x)) + ')';
      ctx.fillRect(x, x === 12 ? -13 : 10, 3, 2);
    }
    ctx.fillStyle = hot;
    ctx.font = 'bold 20px Arial';
    ctx.fillText(Math.ceil(left / 1000), 0, 1);
    ctx.restore();
    if (s.mob==='bomb') blaze({x:p.x+9,y:r.top+6},.55);
    smoke({ x: p.x, y: r.top }, (age / c.smokeMs + i * .37) % 1);
  }

  let tip, extension;
  for (const f of Skills.trails) {
    const age = s.now - f.start, points = f.targets.map(i => center(cells[i]));
    const sweep = clamp((age - c.launchMs) / c.sweepMs);
    const pos = sweep * (points.length - 1);
    // 逐段截取三次曲线，保证每个整数位置都落在格心。
    function point(u) {
      const i = Math.floor(u), t = u - i;
      const a = points[i], b = points[i + 1] || a;
      const prev = points[i - 1] || a, next = points[i + 2] || b;
      const axis = k => a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) +
        t * (1 - t) * ((1 - t) * (b[k] - prev[k]) - t * (next[k] - a[k])) / 2;
      return { x: axis('x'), y: axis('y') };
    }
    const end = point(pos);
    if (s.cast === f) {
      tip = end;
      extension = Math.min(1, age / c.launchMs, (f.duration - age) / c.retractMs);
    }
    if (!pos) continue;
    ctx.save();
    // 数字区域挖空，烟痕只留在笔画之外。
    const board = cells[0].parentElement.getBoundingClientRect();
    ctx.beginPath();
    ctx.rect(board.x, board.y, board.width, board.height);
    for (const cell of cells) {
      if (!cell.textContent) continue;
      const r = cell.getBoundingClientRect();
      ctx.rect(r.left + r.width * .2, r.top, r.width * .6, r.height);
    }
    ctx.clip('evenodd');
    ctx.globalAlpha = .12 * clamp(1 - (age - c.launchMs - c.sweepMs) / c.fireMs);
    ctx.strokeStyle = '#615955';
    for (const w of [7, 15]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let u = 0; u < pos; u += .04) {
        const p = point(u);
        ctx.lineTo(p.x + 2 * Math.sin(u * w), p.y + 2 * Math.cos(u * 37));
      }
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const [i, end] of Skills.burns) burn(i, end - s.now);
  if (s.kindling) sparks(mouth, c.chargeSparks, 35 * s.kindling);
  if (!tip) return;
  jet(tip, extension);
  if (extension === 1) {
    blaze(tip, 1);
    sparks(tip, c.sparks, 62);
    for (const offset of [0, .33, .66]) smoke(tip, (s.now / c.smokeMs + offset) % 1);
  } else if (s.phase > .5) smoke(mouth, 1 - extension);
}
