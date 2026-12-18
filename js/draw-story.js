const StoryArt = (() => {
  const c = Config.story;
  const lines = [
    '又来一个解题的小虫子。', '想带她走？先活下来再说。',
    '你的头巾……我也戴过。', '门后面，没有你要找的东西。',
    '回头吧。趁你还记得自己是谁。', '你终于来了。我等你很久了……另一个我。'
  ];
  const gate = 'M-49 0 L-50 -85 Q0 -145 50 -85 L49 0 M-43 0 L-44 -81 Q0 -134 44 -81 L43 0 M-2 0 L-2 -105 M2 0 L2 -105 M-13 -37 L-10 -37 M10 -37 L13 -37 M-72 0 L72 0 M-82 5 L82 5';
  const fallen = 'M-35 -9 C-36 -23 -14 -22 -14 -9 C-13 5 -35 5 -35 -9 M-34 -13 L-16 -5 M-34 -13 Q-45 -22 -50 -17 L-33 -11 L-47 -7 M-15 -6 L12 -5 L30 -15 L46 -3 M12 -5 L40 0 M-10 -5 L-2 2 L14 3';
  const cage = 'M-49 0 L-49 -82 C-49 -133 49 -133 49 -82 L49 0 Z M-49 -82 L49 -82 M-31 -82 L-31 0 M-9 -82 L-9 0 M13 -82 L13 0 M34 -82 L34 0 M-53 5 L52 5';
  // 章节画共用战斗远景的门与倒下的勇士。
  function chapter(canvas,index) {
    const ctx = canvas.getContext('2d');
    ctx.translate(400,285);
    ctx.scale(2.25,2.25);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#eee9dc';
    ctx.lineCap = 'round';
    const art = [
      'M-141 -103 L-62 -103 L-62 0 L-140 0 Z M-120 -102 L-119 0 M-101 -103 L-103 0 M-84 -103 L-85 0 M-162 -87 L-140 -87 M-62 -87 L138 -87 M-25 -87 L-25 -115 M83 -86 L83 -111 M-62 -16 L140 -16 M25 -16 L25 0 M-11 -67 L-16 -33 M0 -67 L-4 -34 M12 -65 L8 -32 M24 -67 L19 -36 M-24 -42 L35 -61 M53 -65 L48 -32 M66 -67 L61 -31 M80 -66 L73 -36 M91 -67 L87 -34 M40 -39 L103 -63',
      fallen+' M-160 -34 Q-112 -44 -10 -36 Q90 -32 164 -41 M-148 0 L-75 0 M66 1 L123 -1 M103 -53 C76 -52 76 -91 102 -90 C128 -88 126 -54 103 -53 Z M-103 -35 L-111 -55 M-104 -42 L-93 -57',
      gate+' M-49 -46 L-90 -36 L-160 -35 M50 -44 L104 -29 L158 -27 M-34 19 L-2 0 L2 0 L34 19'
    ][index];
    ctx.stroke(sketch(art,performance.now()));
    ctx.globalAlpha = .25;
    ctx.translate(1.5,-1);
    ctx.stroke(new Path2D(art));
  }

  // 表盘和针可缩放到腰间或事件插图中。
  function compass(ctx, angle) {
    ctx.lineWidth = 3;
    ctx.fillStyle = '#fff6dc';
    for (const r of [46,39]) {
      ctx.beginPath();
      ctx.arc(0,0,r,0,Math.PI*2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.stroke(new Path2D('M0 -39 L0 -31 M0 39 L0 31 M39 0 L31 0 M-39 0 L-31 0 M-6 -46 Q0 -65 6 -46'));
    ctx.rotate(angle);
    ctx.fillStyle = '#973a28';
    ctx.fill(new Path2D('M0 -34 L8 0 L-8 0 Z'));
    ctx.stroke(new Path2D('M0 -34 L8 0 L0 34 L-8 0 Z'));
  }

  // 与躯干共用缩放、倒地、被吞和跳劈的变换。
  function hero(ctx,s) {
    ctx.save();
    if (s.story.photo !== '看了') {
      ctx.font = 'bold 22px ' + Config.handFont + ', cursive';
      ctx.fillText('?',101,17);
    }
    if (s.story.compass === '带走') {
      ctx.stroke(new Path2D('M80 92 L70 99'));
      ctx.translate(70,101);
      ctx.scale(.2,.2);
      if (Guide.cell) {
        ctx.shadowColor = ctx.strokeStyle = '#e4b33a';
        ctx.shadowBlur = c.glow;
      }
      compass(ctx, Guide.cell ? s.now/c.spinMs : 0);
    }
    ctx.restore();
  }

  // 笼子在第六关怪物倒下时逐渐显露。
  function prisoner(ctx) {
    if(typeof Game.story.fake==='boolean') Princess.figure(ctx,false);
    else for(const x of [-16,16]){
      ctx.save();ctx.translate(x,0);ctx.scale(.72,.85);Princess.figure(ctx,false);ctx.restore();
    }
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D(cage));
  }

  // 环境画在人物之前，所有笔画只落在战斗画布内。
  function background(ctx,s,ink) {
    const n = s.story.sanity;
    const chapter = Config.chapter(Game.level);
    const t = (s.now-StoryArt.started+2600)%c.ambientMs;
    ctx.save();
    ctx.translate(241,119);
    ctx.globalAlpha = .17;
    if (chapter === 3) ink(gate,2);
    if (chapter === 2 && t < 7200) {
      ctx.globalAlpha *= Math.sin(Math.PI*t/7200);
      ink(fallen,3);
    }
    ctx.translate(-30,-70);
    if (n <= c.dark && t < 520) {
      ctx.globalAlpha = .28*Math.sin(Math.PI*t/520);
      ink('M-33 0 C-37 -43 34 -47 35 0 C38 46 -32 48 -33 0 M-16 -16 L-12 -4 M14 -17 L12 -6 M-24 2 Q0 39 25 1 M-20 5 L-21 13 M-13 12 L-15 20 M-5 17 L-6 25 M5 16 L6 25 M13 12 L16 20 M19 6 L23 12',3);
    } else if (n > c.dark && n <= c.gray && t < 6000) {
      ctx.globalAlpha = .18*Math.sin(Math.PI*t/6000);
      ctx.scale(t/4000,t/4000);
      ink('M-16 0 Q-23 -21 1 -16 Q27 -21 18 2 Q24 24 -6 18 Q-25 18 -16 0 M25 22 L29 17 L33 25 Z',1,true);
    } else if (n >= c.bright && t < 6200) {
      ctx.translate(100-t/28, t/64-57+10*Math.sin(t/400));
      ctx.rotate(t/650);
      ctx.globalAlpha = .9;
      ctx.fillStyle = '#689549';
      ink('M-13 0 Q-4 -16 15 0 Q0 14 -13 0',1,true);
      ink('M-16 1 L7 -1',1);
    }
    ctx.restore();
    if (Game.route?.levels[Game.level] === 'princess' && !s.challenge && s.defeat && !s.story.princess) {
      ctx.save();
      ctx.globalAlpha = s.defeat;
      ctx.translate(387,122);
      prisoner(ctx);
      ctx.restore();
    }
  }

  // 气泡放在血条左侧，反击时让出血条经过的区域。
  function speech(ctx,s) {
    const age = s.now-StoryArt.started-Config.anim.entryMs;
    if (age < 0 || age > c.speechMs || s.defeat || s.eat !== undefined || s.enemyX < -24) return;
    const dark = s.story.sanity <= c.dark;
    const words = s.challenge ? '赌命吗？' : lines[Game.level / Config.boss.interval - 1];
    const rows = Config.phone.matches ? (words+(dark?'嘻嘻嘻……':'')).match(/.{1,10}/g) : words.length > 15 ? [words.slice(0,14),words.slice(14)] : [words];
    if (dark && !Config.phone.matches) rows[1] = (rows[1] || '')+'嘻嘻嘻……';
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.translate(s.challenge ? 263 : 239,4);
    if(Config.phone.matches){
      const scale=Math.min(1.55,226/(Math.max(...rows.map(r=>r.length))*13+16));
      ctx.scale(scale,scale);
    }
    const w = Math.max(...rows.map(r=>r.length))*13+16;
    const h = rows.length*15+8;
    const path = sketch(`M0 5 Q-1 0 -6 0 L-${w-6} 1 Q-${w} 1 -${w} 7 L-${w} ${h-5} Q-${w} ${h} -${w-5} ${h} L-15 ${h} L9 ${h+8} L-3 ${h-3} Q1 ${h-4} 0 5 Z`,s.now);
    ctx.lineWidth = 1.6;
    ctx.fillStyle = '#fffdf4';
    ctx.fill(path);
    ctx.stroke(path);
    ctx.fillStyle = dark ? '#b51e29' : '#221d18';
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px ' + Config.handFont + ', sans-serif';
    rows.forEach((row,i)=>ctx.fillText(row,-w/2+(dark ? Math.sin(s.now/19) : 0),15+i*15+(dark ? Math.cos(s.now/16) : 0)));
    ctx.restore();
  }

  // 事件插图独立重绘，罗盘旋转到弹窗关闭。
  function icon(canvas,key) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,160,160);
    ctx.save();
    ctx.translate(80,82);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    if (key === 'compass') {
      ctx.scale(1.35,1.35);
      compass(ctx,performance.now()/135);
      requestAnimationFrame(()=>{ if (canvas.isConnected) icon(canvas,key); });
    } else if (key === 'princess') {
      ctx.translate(0,62);
      prisoner(ctx);
    } else if (key === 'abby') {
      ctx.translate(-10,45);
      ctx.scale(2.8,2.8);
      Princess.dog(ctx,0,false);
      ctx.strokeStyle = '#b63828';
      ctx.lineWidth = 1.6;
      ctx.stroke(new Path2D('M-7 -14 L-3 -8 M-2 -14 L-7 -8 M5 -15 L10 -12'));
    } else if (key === 'bone') {
      ctx.rotate(-.5);
      ctx.stroke(new Path2D('M-40 -9 C-53 -40 -85 -9 -61 0 C-83 17 -50 34 -40 9 L40 9 C53 40 85 9 61 0 C83 -17 50 -34 40 -9 Z'));
    } else {
      ctx.scale(.16,.16);
      ctx.translate(-480,-340);
      Photo.portrait(canvas);
    }
    ctx.restore();
  }
  return { chapter, hero, background, speech, icon };
})();
