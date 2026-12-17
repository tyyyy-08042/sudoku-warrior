const Photo = (() => {
  // 全家福与门前相迎共用轮廓，孩子两手正好接到父母手心。
  function family(c,home=false,open=0) {
    const line=home?'#362920':'#704a2a', page=home?'#ffebc4':'#f5dfaa';
    c.save();
    c.lineCap=c.lineJoin='round';
    c.strokeStyle=line;
    function draw(d,fill,w=8) {
      const p=new Path2D(d);
      if(fill) { c.fillStyle=fill; c.fill(p); }
      c.lineWidth=w;
      c.stroke(p);
      c.save();
      c.translate(2,-1);
      c.globalAlpha*=.26;
      c.stroke(p);
      c.restore();
    }
    // 头顶为帽檐留白，裙摆避开脚线。
    function person(side) {
      const kid=!side,mom=side===1;
      c.save();
      c.translate(480+side*196,kid?384:232);
      if(kid)c.scale(.6,.6);
      if(mom)draw('M-69 76Q-91 -80 0 -84Q86 -83 72 74L91 95Q0 116 -90 94Z',home?'#76432e':'#ab8051');
      draw('M0 69L0 209M-59 320L0 209L58 320M-59 320l-14 -1M58 320l16 -2',null,12);
      if(home){
        const y=158-open*107;
        draw('M0 115Q-68 150 -133 '+y+'M0 115Q63 150 133 '+y,null,11);
      }else if(kid)draw('M-110 90L0 115L110 90',null,13);
      else {
        c.save();
        c.scale(side,1);
        draw('M-130 206L-65 171L0 115Q64 151 85 209',null,11);
        c.restore();
      }
      if(mom)draw('M0 98L-75 248Q0 266 75 248Z',home?'#e8896b':'#debc83');
      draw('M-71 0C-72 -98 73 -94 71 0C70 96 -71 94 -71 0Z',page);
      if(mom)draw('M-71 -4Q-65 -77 0 -74Q69 -71 70 -1Q28 -16 13 -46Q-16 -13 -71 -4Z',home?'#76432e':'#ab8051',5);
      if(side===-1)draw('M-95 -46L-56 -51L-46 -108L43 -106L56 -54L96 -45Z',home?'#6496aa':'#c8a36d');
      draw('M-40 3Q-29 -14 -18 3M18 3Q29 -14 40 3M-24 24Q0 52 24 24',null,7);
      c.restore();
    }
    person(-1);
    person(1);
    if(!home)person(0);
    c.restore();
  }

  // 同战斗勇士的偏侧眼位和头巾。下方的纸白反光照出空眼。
  function merchant(c) {
    c.fillStyle='#09090c';
    c.fillRect(0,0,320,320);
    c.save();
    c.translate(178,147);
    c.scale(4,4);
    c.lineWidth=1.2;
    c.strokeStyle='#625d55';
    c.fillStyle='#27252a';
    const knot=new Path2D('M-19 -4Q-38 -20 -43 -10L-24 -2Q-35 -1 -41 10L-20 3Z');
    c.fill(knot);
    c.stroke(knot);
    const head=new Path2D('M23 0C23 -31 -23 -31 -23 0C-23 31 23 31 23 0Z');
    c.fill(head);
    c.stroke(head);
    c.clip(head);
    c.fillStyle='#999185';
    c.fill(new Path2D('M-25 0Q0 16 25 -6V24H-25Z'));
    c.fillStyle='#fff2cc';
    c.fill(new Path2D('M-25 6Q0 24 25 6V25H-25Z'));
    c.strokeStyle='#bdb5a4';
    c.stroke(new Path2D('M-23 -2L22 -9M-22 -8L19 -15'));
    c.fillStyle='#060507';
    for(const x of [6,16]){
      c.beginPath();
      c.ellipse(x,4,3.6,5.3,0,0,Math.PI*2);
      c.fill();
    }
    c.restore();
  }

  // 四条边的缺口由固定序列生成，右下角缺损最重。
  function portrait(canvas,solo=false) {
    const c=canvas.getContext('2d');
    if(solo)return merchant(c);
    c.save();
    const p=new Path2D();
    p.moveTo(21,22);
    for(let i=1;i<=45;i++)p.lineTo(20+i*20,12+i*37%19+(i===13?38:0));
    for(let i=1;i<=23;i++)p.lineTo(945-i*19%23,12+i*20);
    p.lineTo(880,493);
    p.lineTo(889,525);
    p.lineTo(827,548);
    p.lineTo(819,591);
    p.lineTo(762,620);
    for(let i=37;i>=1;i--)p.lineTo(i*20,664-i*29%21-(i===7?45:0));
    for(let i=31;i>0;i--)p.lineTo(13+i*29%22,i*20);
    p.closePath();
    c.fillStyle='#efd6a0';
    c.fill(p);
    c.save();
    c.clip(p);
    for(const [w,color] of [[110,'#c5965d'],[63,'#734225'],[29,'#2b1c17']]){
      c.strokeStyle=color;
      c.lineWidth=w;
      c.stroke(p);
    }
    c.strokeStyle='#a3723f';
    c.lineWidth=6;
    c.stroke(new Path2D('M78 491Q388 442 866 470M133 480L130 363M126 394C14 393 69 313 92 308C96 212 221 289 179 324Q212 393 126 394ZM803 457V350L872 290L919 333M778 371L871 278L922 321M843 456V399H879V456'));
    family(c);
    c.strokeStyle='#86532b35';
    c.lineWidth=9;
    c.beginPath();
    c.ellipse(544,136,85,67,.24,0,Math.PI*2);
    c.stroke();
    c.stroke(new Path2D('M395 0L438 680M0 350L960 299'));
    c.translate(6,5);
    c.strokeStyle='#fff6d55c';
    c.lineWidth=4;
    c.stroke(new Path2D('M395 0L438 680M0 350L960 299'));
    c.restore();
    c.fillStyle='#70685a';
    for(let i=0;i<19;i++)c.fillRect(836+i*43%105,595+(i*i*13+7*i)%67,5+i%9,4);
    c.restore();
  }

  // 在事件模态框之上打开照片，避免被遮罩盖住。
  async function view() {
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'padding:0;border:0;max-width:none;max-height:none';
    document.body.append(dialog);
    dialog.oncancel = e=>e.preventDefault();
    dialog.showModal();
    await Story.screen(Config.story.photoMs,panel=>{
      const canvas = document.createElement('canvas');
      canvas.className = 'photo';
      canvas.width = 960;
      canvas.height = 680;
      portrait(canvas);
      panel.append(canvas);
    },false,dialog);
    dialog.remove();
  }

  // 斜向火线从右下的焦角向左上推进。
  function burn(canvas) {
    const start=performance.now(), c=canvas.getContext('2d');
    return new Promise(resolve=>{
      function frame(now) {
        const t=Math.min(1,(now-start)/Config.story.burnMs), edge=250-230*t;
        c.clearRect(0,0,160,160);
        c.save();
        c.beginPath();
        c.moveTo(0,0);
        c.lineTo(edge,0);
        c.lineTo(0,edge);
        c.clip();
        StoryArt.icon(canvas,'photo');
        c.restore();
        c.fillStyle='#57504a';
        for(let i=0;i<48*t;i++) c.fillRect(26+i*23%106,127+i*17%19,7,3);
        if(t===1)return resolve();
        for(let x=8;x<157;x+=7){
          const y=edge-x;
          if(y<26||y>136)continue;
          c.fillStyle=x%2?'#ffb322':'#db4824';
          c.beginPath();
          c.moveTo(x-7,y+5);
          c.lineTo(x-5,y-21-11*Math.sin(x+now/55));
          c.lineTo(x+7,y-3);
          c.fill();
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  return { view, burn, portrait, family };
})();
