const Photo = (() => {
  // 用渐变填出圆润的脸、衣服和手臂。
  function portrait(canvas,solo=false) {
    const ctx = canvas.getContext('2d');
    const dark = solo===true;
    // 同一光源下的椭圆体。
    function oval(x,y,w,h,light,shade=light) {
      const g = ctx.createRadialGradient(x-w*.3,y+h*(dark?.72:-.35),0,x,y,Math.max(w,h));
      g.addColorStop(0,light);
      g.addColorStop(1,dark?'#0e0e13':shade);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
      ctx.fill();
    }
    // 父母微微向中间倾斜，小男孩站在前面。
    function person(x,y,scale,tilt,shirt,shadow,mother=false,arms=0,rightArm=arms) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(tilt);
      ctx.scale(scale,scale);
      if (mother) oval(0,38,94,122,'#80523e','#41291e');
      for (const side of [-1,1]) {
        oval(side*45,308,40,131,'#797873','#383737');
        ctx.save();
        ctx.translate(side*82,114);
        ctx.rotate(-side*(side>0?rightArm:arms));
        ctx.translate(-side*82,-114);
        oval(side*95,171,31,91,shirt,shadow);
        oval(side*95,252,23,26,'#ffe1b7','#c98559');
        ctx.restore();
      }
      oval(0,164,99,119,shirt,shadow);
      oval(0,67,35,31,'#ffdbac','#b87252');
      oval(0,-14,84,81,'#805641','#39231d');
      for (const side of [-1,1]) oval(side*72,9,15,23,'#f2b988','#c27b54');
      oval(0,0,75,77,'#ffe9c7','#d79063');
      ctx.fillStyle = '#513327';
      ctx.fill(new Path2D('M-76 4 Q-91 -100 5 -90 Q92 -86 76 7 Q65 -31 25 -54 Q11 -33 -32 -29 L-14 -46 Q-67 -30 -76 4'));
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#513327';
      ctx.lineCap = 'round';
      if (dark) {
        for (const side of [-1,1]) {
          oval(side*32,7,15,11,'#978778','#272027');
          oval(side*32,5,9,11,'#0b090b');
        }
        ctx.strokeStyle = '#251d21';
        ctx.stroke(new Path2D('M-17 40 Q0 36 17 40'));
        ctx.restore();
        return;
      }
      ctx.stroke(new Path2D('M-43 6 Q-32 -9 -21 6 M21 6 Q32 -9 43 6'));
      oval(-45,23,13,7,'#e99078','#efa57d');
      oval(45,23,13,7,'#e99078','#efa57d');
      ctx.fillStyle = '#84392e';
      ctx.fill(new Path2D('M-26 30 Q0 39 26 30 Q0 75 -26 30'));
      ctx.fillStyle = '#fff5d5';
      ctx.fill(new Path2D('M-23 31 Q0 38 23 31 Q0 48 -23 31'));
      ctx.restore();
    }
    if (typeof solo === 'function') return solo(person,oval);
    if (dark) {
      ctx.fillStyle = '#08080b';
      ctx.fillRect(0,0,320,320);
    }
    if (solo) return person(160,130,1.2,-.04,'#ffda7b','#b8763b');
    ctx.fillStyle = '#fff7de';
    ctx.fillRect(0,0,960,680);
    ctx.beginPath();
    ctx.rect(30,30,900,594);
    ctx.clip();
    const sky = ctx.createLinearGradient(0,0,0,620);
    sky.addColorStop(0,'#a4c4c6');
    sky.addColorStop(.6,'#ffebb8');
    sky.addColorStop(1,'#a69961');
    ctx.fillStyle = sky;
    ctx.fillRect(0,0,960,680);
    oval(766,132,65,65,'#fffad2','#ffe9ad');
    oval(210,538,600,198,'#d2cf8a','#7e8f66');
    oval(822,600,600,211,'#d4c67f','#879460');
    person(335,174,1.15,.14,'#89a5ac','#465766');
    person(625,203,1.07,-.14,'#d68d70','#8d4a42',true);
    person(480,363,.75,-.04,'#ffda7b','#b8763b');
    const grain = ctx.getImageData(0,0,960,680);
    for (let i=0;i<grain.data.length;i+=4) {
      const noise = Math.random()*29-14;
      for (let j=0;j<3;j++) grain.data[i+j] += noise;
    }
    ctx.putImageData(grain,0,0);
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

  // 自下而上擦除照片，火舌后留下灰烬。
  function burn(canvas) {
    const start = performance.now();
    const ctx = canvas.getContext('2d');
    return new Promise(resolve=>{
      // 最后一帧只保留灰烬。
      function frame(now) {
        const t = Math.min(1,(now-start)/Config.story.burnMs);
        const edge = 140*(1-t);
        ctx.clearRect(0,0,160,160);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0,0,160,edge);
        ctx.clip();
        StoryArt.icon(canvas,'photo');
        ctx.restore();
        ctx.fillStyle = '#57504a';
        for (let i=0;i<48*t;i++) ctx.fillRect(26+i*23%106,127+i*17%19,7,3);
        if (t===1) return resolve();
        for (let i=0;i<16;i++) {
          ctx.fillStyle = i%2 ? '#ffb322' : '#db4824';
          const x = 16+i*8;
          ctx.beginPath();
          ctx.moveTo(x-7,edge+4);
          ctx.lineTo(x+6,edge-26-15*Math.sin(i+now/55));
          ctx.lineTo(x+8,edge+5);
          ctx.fill();
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  return { view, burn, portrait };
})();
