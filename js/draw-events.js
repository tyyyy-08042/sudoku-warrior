const EventArt = (() => {
  const ink = '#211f1b';
  // 每幅画在同一张 160 像素纸面上落笔，细线用于排线和裂纹。
  const paths = {
    fallen: [
      'M54 99 C73 73 29 52 17 81 C6 110 40 123 54 99 Z M53 98 L93 109 L114 88 L142 110 M93 109 L137 119 M65 101 L82 86 L92 91 M68 103 L56 118 L85 122',
      'M17 82 L56 95 M20 76 L59 89 M18 81 Q5 67 8 58 L21 76 L20 55 L26 73 M29 94 L30 97 M39 98 L40 101 M6 128 L107 128 M119 127 L152 126 M101 62 L143 29 L135 45 L108 69 M95 55 L114 76 M104 65 L92 77'
    ],
    mirror: [
      'M31 71 C29 -9 132 -10 129 73 C128 151 28 149 31 71 Z M39 70 C39 3 121 1 121 72 C120 141 39 140 39 70 Z M74 131 L71 151 L90 151 L86 131',
      'M56 65 C54 31 106 33 105 66 C105 101 55 99 56 65 Z M57 54L103 48M56 54Q44 41 42 52L55 56L43 65L57 60M69 60 L70 65 M91 60 L92 65 M67 72 Q80 88 94 72 M97 26 L83 53 L88 73 L75 85 L73 119 M84 53 L62 45 L48 37 M75 85 L56 87 L45 100'
    ],
    well: [
      'M22 76 C20 45 141 44 138 76 L132 126 Q80 155 27 125 Z M22 76 C27 104 129 104 138 76 M38 75 C38 58 124 58 122 75 C119 91 39 90 38 75 Z M29 58 L29 21 L132 20 L132 58 M24 16 L138 15',
      'M81 21 L82 84 M76 22 L75 35 L87 35 L88 21 M25 93 Q79 124 135 93 M26 111 Q81 141 134 111 M51 93 L52 104 M83 99 L83 108 M116 93 L115 104 M67 109 L67 125 M98 109 L98 125 M45 119 L45 133 M113 120 L112 134'
    ],
    merchant: [
      'M30 74 Q45 16 78 9 Q118 22 128 72 L109 89 Q138 105 144 142 L16 142 Q23 103 51 87 Z M45 70 Q81 -4 113 69 Q82 118 45 70 Z M51 87 L78 105 L109 89 M78 105 L80 142',
      'M34 69 L59 31 M101 35 L122 73 M38 81 L60 97 M108 98 L125 79 M42 116 L63 122 L68 135 M119 116 L96 121 L91 135 M84 113 L87 114 M84 125 L87 126'
    ],
    wall: [
      'M9 31 L149 29 M13 63 L146 62 M10 103 L149 101 M15 134 L145 132 M41 31 L41 63 M103 30 L102 62 M23 63 L22 103 M131 63 L132 102 M57 102 L56 134 M111 102 L110 132',
      'M46 71 L42 95 M58 69 L54 95 M70 72 L66 94 M82 70 L78 96 M37 94 L89 72 M99 73 L94 94 M110 70 L107 94 M76 30 L69 43 L80 48 L73 60 M74 48 L58 50 M27 110 L18 118 M34 111 L20 126'
    ],
    musicbox: [
      'M21 80 L88 66 L131 82 L67 102 Z M21 80 L24 118 L67 140 L130 117 L131 82 M67 102 L67 140 M21 80 L13 36 L82 26 L88 66 M130 99 L149 96 L147 78 L140 79',
      'M26 71 L21 43 L75 35 L79 61 Z M42 81 L84 73 L111 82 L68 94 Z M51 79 L73 92 M61 77 L84 89 M72 75 L95 86 M38 106 L49 111 L48 120 L37 115 Z M81 126 L103 118'
    ],
    imp: [
      'M40 64 Q18 52 27 26 Q37 45 57 44 Q80 34 103 45 Q124 45 133 24 Q140 52 120 66 C138 127 23 127 40 64 Z M40 62 L121 54 M39 69 L122 62 M48 65 Q17 58 10 83 L39 70 L18 99 M57 109 Q33 137 67 135 L78 119 L93 136 Q130 139 104 108',
      'M53 79 L68 74 M92 74 L106 79 M61 82 L61 87 M100 82 L100 87 M70 101 Q80 91 90 101 M54 86 Q43 101 56 99 Q62 97 54 86 M106 86 Q96 102 108 100 Q115 99 106 86 M25 142 L139 142'
    ],
    gambler: [
      'M36 72 C5 65 16 12 58 12 C105 10 115 63 84 71 L82 89 L38 89 Z M60 89 L60 142 M35 109 Q59 96 88 108 M34 120 Q59 108 85 119 M40 131 Q62 121 80 128 M53 99 L18 113 L11 91 M66 99 L111 73 L137 76',
      'M34 48 C32 31 56 31 54 49 C53 66 33 65 34 48 M66 47 C65 31 88 31 88 47 C88 64 65 64 66 47 M56 68 L60 61 L65 68 Z M39 76 L81 75 M49 73 L49 88 M60 74 L60 88 M71 74 L71 87'
    ],
    campfire: [
      'M29 111 L123 141 L130 126 L36 96 Z M23 126 L118 96 L131 107 L32 143 Z M66 106 Q39 94 56 61 Q58 78 69 79 Q63 59 88 41 Q82 61 95 72 L103 59 Q123 87 93 104',
      'M74 99 Q70 90 84 77 Q81 86 90 93 L87 100 M43 107 L59 111 M103 127 L119 132 M40 131 L107 108 M12 148 L140 147 M71 45 C58 31 88 30 77 13 M111 50 Q127 36 113 23 M40 70 L32 60'
    ],
    diary: [
      'M34 22 L124 12 L136 128 L117 135 L110 130 L92 139 L79 135 L63 144 L48 141 L41 91 L49 85 L39 81 Z',
      'M52 40 L106 33 M53 54 L117 46 M54 68 L106 62 M56 83 L120 75 M58 98 L109 92 M60 112 L119 105 M62 125 L83 123'
    ]
  };

  // 镜中的倒影短暂露出没有头巾的额头。
  function face(ctx) {
    ctx.fillStyle = '#fffdf4';
    const head = new Path2D('M114 64C114 18 46 18 46 64C46 110 114 110 114 64Z');
    ctx.fill(head);
    ctx.stroke(head);
    ctx.stroke(new Path2D('M57 62L58 69M72 62L73 69'));
  }

  // 骰子以减速旋转和弹跳落在骷髅右侧。
  function dice(ctx,t,won) {
    ctx.save();
    ctx.translate(121,120-37*Math.abs(Math.sin(t*3*Math.PI))*(1-t));
    ctx.rotate(-.18+Math.PI*4*(1-t)**2);
    ctx.fillStyle = '#fffbed';
    ctx.fillRect(-19,-19,38,38);
    ctx.strokeRect(-19,-19,38,38);
    ctx.fillStyle = ink;
    const count = t < 1 ? 1+Math.floor(10*t)%6 : (won === undefined ? 4 : won ? 6 : 1);
    const dots = [[0,0],[-10,-10],[10,10],[10,-10],[-10,10],[-10,0],[10,0]];
    for (const [x,y] of dots.slice(count%2 ? 0 : 1,count%2 ? count : count+1)) {
      ctx.beginPath();
      ctx.arc(x,y,3,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 音符只作画面反馈。
  function notes(ctx,t) {
    for (let i=0;i<3;i++) {
      ctx.save();
      const p = (t+i/3)%1;
      ctx.globalAlpha = Math.sin(p*Math.PI);
      ctx.translate(95+i*19+6*Math.sin(p*6),68-56*p);
      ctx.rotate(.2);
      ctx.stroke(new Path2D('M0 0 L0 -15 L7 -11'));
      ctx.beginPath();
      ctx.ellipse(-4,0,5,3,-.5,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 固定底图笔迹，动画只改动局部。
  function draw(canvas,id,t=1,won) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,160,160);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = ctx.strokeStyle = ink;
    paths[id].forEach((path,i) => {
      ctx.lineWidth = i ? 2.4 : 3.7;
      ctx.stroke(new Path2D(path));
    });
    if (id === 'mirror' && t < 1) face(ctx);
    if (id==='mirror' && Game.story.eye) WitchArt.patch(ctx,69,62,.84);
    if (id === 'musicbox' && t < 1) notes(ctx,t);
    if (id === 'gambler') dice(ctx,t,won);
  }

  // 弹窗提前关闭时立即停止绘制。
  function animate(canvas,id,ms,won) {
    const start = performance.now();
    return new Promise(resolve => {
      // 结束帧恢复静态插图。
      function frame(now) {
        const t = Math.min(1, Math.max(0,(now-start)/ms));
        draw(canvas,id,t,won);
        if (t === 1 || !canvas.isConnected) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  return { draw, animate };
})();
