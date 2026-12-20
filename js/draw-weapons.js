// 棋盘特效全部浮在按钮之上，震动只改变战斗画布内的坐标。
const WeaponArt = {
  c:Config.weapons,
  paths:{
    aim:'M24 7A17 17 0 1 1 23.9 7M24 2V15M24 33V46M2 24H15M33 24H46M22 24H26M24 22V26',
    reflect:'M5 8Q24 12 24 3Q29 10 43 8Q43 35 24 44Q5 34 5 8ZM14 16L26 29L35 17M26 18L35 17L34 26',
    fang:'M4 9Q23 19 44 9Q42 30 34 41L29 17L24 24L19 17L13 41Q4 28 4 9ZM9 16L13 29',
    arrow:'M5 42L41 6L35 21L30 17L26 12L41 6M10 37L4 36L14 26L20 27M11 37V44L21 34L20 27',
    bomb:'M17 14A15 15 0 1 0 28 16L30 11L19 8ZM25 10Q27 2 35 9M39 6L42 2M40 11H46M37 15L41 19M11 27Q12 22 17 21',
    steal:'M15 6H35Q35 15 27 18Q35 22 35 29H15Q15 22 23 18Q15 14 15 6ZM20 11H30L25 15ZM4 32L10 28L19 34H30Q34 37 28 39H18M31 35L41 27Q47 28 42 34L30 44H17L4 38'
  },

  // 清除跨关的残影。
  reset() {
    this.slowUntil=0;
    this.hit=this.sum=this.lift=this.castAt=null;
    this.arc?.remove();
    this.arc=this.heroAnchor=null;
    this.reds=[];
  },

  // 使用背包同源的矢量轮廓生成本地指针。
  cursor(id) {
    const path=this.paths[id.replace('2','')]+(id.endsWith('2')?'M38 3V15M32 9H44':'');
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 48 48"><path d="'+path+
      '" stroke="white" stroke-width="6" fill="none"/><path d="'+path+'" stroke="#a02b1c" stroke-width="3" fill="none"/></svg>';
    document.body.style.setProperty('--scope','url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 18 18, crosshair');
    document.body.classList.add('aiming');
  },

  // 清除上一次预览，保留原来的普通选中格。
  clear() {
    document.body.classList.remove('aiming');
    document.querySelectorAll('.scope,.held,.origin').forEach(el=>el.classList.remove('scope','held','origin'));
  },

  // 深色圈表示已选定的第一枚准星。
  preview(a,cells,held) {
    const grid=document.getElementById('board').children, keys=document.getElementById('keys').children;
    Array.from(grid).forEach((el,i)=>{
      el.classList.toggle('scope',cells.includes(i));
      el.classList.toggle('held',held.includes(i));
      el.classList.toggle('origin',a.kind!=='aim' && a.i===i);
    });
    Array.from(keys).forEach((el,i)=>{
      el.classList.toggle('scope',a.kind==='aim' && i+1===a.digit && i+1!==a.first);
      el.classList.toggle('held',i+1===a.first);
    });
    document.getElementById('slots').children[a.slot].classList.add('origin');
  },

  // 所有临时图形在动画完成后自行回收。
  sprite(html,x,y,size,frames,ms,delay=0) {
    const el=document.createElement('div');
    el.className='inkBurst';
    el.innerHTML=html;
    Object.assign(el.style,{left:x-size/2+'px',top:y-size/2+'px',width:size+'px',height:size+'px'});
    document.body.append(el);
    const anim=el.animate(frames,{duration:ms,delay,fill:'both',easing:'ease-out'});
    return anim.finished.catch(()=>{}).then(()=>el.remove());
  },

  // 从倒下的怪物向空槽抛出图标。
  fly(id,index) {
    const b=document.getElementById('battle').getBoundingClientRect();
    const r=document.getElementById('slots').children[index].getBoundingClientRect();
    const x=b.x+.81*b.width,y=b.y+.63*b.height,dx=r.x+r.width/2-x,dy=r.y+r.height/2-y;
    return this.sprite(Items.icon(id),x,y,48,{translate:['0px 0px',dx*.48+'px -38px',dx+'px '+dy+'px'],
      rotate:['-30deg','15deg','0deg'],scale:[.4,1.3,.85]},Config.items.flyMs);
  },

  // 宫中心与单格中心使用实际屏幕坐标。
  center(i,box=false) {
    const {rows,cols,size}=Game.spec;
    const r=document.getElementById('board').children[i].getBoundingClientRect();
    return [r.x+r.width*(box?cols/2-i%cols:.5),r.y+r.height*(box?rows/2-Math.floor(i/size)%rows:.5),r.width];
  },

  // 滚入、爆圈、带重力的纸片和墨点。
  explode(a) {
    const [x,y,w]=this.center(a.i,true);
    const [sx,sy]=a.from===undefined ? [x-w*2,y+w*2] : this.center(a.from,true);
    const ms=this.c.windupMs;
    this.sprite(Items.icon('bomb'),x,y,w,{translate:[(sx-x)+'px '+(sy-y)+'px','0px 0px'],
      rotate:['-300deg','0deg'],scale:[.5,1.2]},ms);
    this.sprite('<i class="blast"></i>',x,y,w*3,{scale:[.1,1.25],opacity:[1,0]},this.c.burstMs,ms);
    for (let j=0;j<24;j++) {
      const angle=j*2.4,r=w*(1+Math.random()*1.4),dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
      this.sprite(j%2?'<i class="inkDot"></i>':'<i class="scrap"></i>',x,y,4+Math.random()*8,{
        translate:['0px 0px',dx+'px '+dy+'px',dx*1.18+'px '+(dy+w)+'px'],
        rotate:['0deg',j*47+'deg'],opacity:[1,1,0]},this.c.burstMs,ms);
    }
  },

  // 从边界拉出整条箭轨，十字箭同时绘制两条。
  shoot(a,column) {
    const [x,y,w]=this.center(a.i),r=document.getElementById('board').getBoundingClientRect();
    const span=r.width;
    const shape='<svg viewBox="0 0 100 100" style="transform:rotate('+(column?90:0)+'deg)"><path stroke="#be4123" d="M1 50L98 50L89 46M98 50L89 54M8 47L15 50L8 53"/></svg>';
    this.sprite(shape,column?x:r.x+span/2,column?r.y+span/2:y,span,{
      clipPath:[column?'inset(0 0 100% 0)':'inset(0 100% 0 0)','inset(0)'],opacity:[1,1,0]
    },this.c.windupMs+this.c.stepMs*span/w*.5);
  },

  // 先逐个套圈，再在同一帧收紧准星。
  launch(a,cells) {
    const ms=this.c.windupMs;
    if (a.kind==='bolt') {
      this.lift=performance.now();
      this.arc?.remove();
      this.arc=document.createElementNS('http://www.w3.org/2000/svg','svg');
      this.arc.classList.add('thunder');
      this.arc.innerHTML='<path stroke="#85491b" stroke-width="6"/><path stroke="#fff591" stroke-width="3"/>';
      this.targets=cells;
      document.body.append(this.arc);
      const arc=this.arc;
      arc.animate({opacity:[1,.85,1,0]},this.c.liftMs).onfinish=()=>arc.remove();
    }
    if (a.kind==='bomb') this.explode(a);
    if (a.kind==='arrow') {
      this.shoot(a,a.id==='arrow' && a.column);
      if (a.id==='arrow2') this.shoot(a,true);
    }
    if (a.kind==='aim') cells.forEach((i,j)=>{
      const [x,y,w]=this.center(i),delay=ms*.7*j/cells.length;
      this.sprite(Items.icon('aim'),x,y,w,{scale:[2,1,.85,.1],opacity:[0,1,1,0]},ms-delay+65,delay);
      this.sprite('<i class="pierce"></i>',x,y,w,{scale:[.1,1.5],opacity:[1,0]},this.c.burstMs,ms);
    });
  },

  // 用剑身自身的画布变换追踪剑尖，包含镜头缩放、击退和抖动。
  connect(ctx,sharp) {
    if (!this.arc?.isConnected) return;
    const canvas=ctx.canvas, r=canvas.getBoundingClientRect();
    const point=(x,y)=>{
      const p=new DOMPoint(x,y).matrixTransform(ctx.getTransform());
      return [r.x+p.x*r.width/canvas.width,r.y+p.y*r.height/canvas.height];
    };
    const [x,y]=sharp?point(216,23):point(206,30);
    const [cx,cy]=point(85,82);
    this.heroAnchor={getBoundingClientRect:()=>new DOMRect(cx-22,cy-40,44,80)};
    const d=this.targets.map(i=>{
      const [u,v]=this.center(i);
      let line='M'+x+' '+y;
      for (let j=1;j<8;j++) line+=' L'+(x+(u-x)*j/8+(j%2?9:-9))+' '+(y+(v-y)*j/8);
      return line+' L'+u+' '+v;
    }).join(' ');
    for (const path of this.arc.children) path.setAttribute('d',d);
  },

  // 覆盖尚在闪红的错误数字，闪电独立绘制。
  write(i,bolt) {
    const cell=document.getElementById('board').children[i];
    clearTimeout(cell.flashTimer);
    cell.classList.remove('error');
    cell.textContent=Game.answer[i];
    cell.animate({color:['#c63b19','#181511'],background:['#ffce6a','transparent'],scale:[.55,1.15,1]},this.c.burstMs);
    if (bolt) {
      cell.animate({boxShadow:['inset 0 0 22px #ffbc18','none']},this.c.burstMs);
    }
    UI.highlight();
  },

  // 记录直接使用和吸血起点，连发时保留每一颗血珠。
  cast(id) { this.castAt={id,start:performance.now()}; },
  drain() { this.reds.push(performance.now()); },

  // 受击顿帧只作用于画面，绝不移动棋盘。
  impact(damage,bounce=false,manual=false) {
    this.hit={start:performance.now(),damage,bounce,manual};
  },

  // 合计只包含实际扣除的血量。
  total(damage) {
    this.sum={start:performance.now(),damage};
    if (!Game.monsterHp) this.slowUntil=this.sum.start+this.c.slowMs;
  },

  // 同一受击曲线供普通攻击、反弹和武器共用。
  pose(s,now) {
    s.combo=Combo.count;
    s.raise=this.lift && now-this.lift<this.c.liftMs;
    if (s.raise) s.brace=0;
    if (Weapons.stunned) s.hover=0;
    const h=this.hit;
    if (!h) return;
    const age=now-h.start;
    const duration=h.bounce?this.c.burstMs:Config.anim.hurtMs;
    const slow=this.slowUntil>now;
    const t=Math.max(0,age-this.c.stopMs)/(slow?this.c.slowMs:duration);
    if (t>=1) return;
    const power=Math.min(3,.75+Math.sqrt(h.damage)*.45);
    s.white=age<this.c.stopMs && h.damage;
    const u=Math.sqrt(t);
    s.enemyX+=h.bounce?Math.min(1,t*4,2-2*t)*(s.boss?85:43):power*9*Math.sin(Math.PI*(.24+.76*u));
    if (h.bounce) {
      s.hop-=20*Math.sin(t*Math.PI);
      s.tilt=.32*Math.sin(t*Math.PI);
      if (t>.24 && t<.54) s.dx+=7*Math.sin(t*70);
    }
    if (slow) s.tilt=.3*u;
    s.dx+=Math.cos(t*23)*power*3*(1-t);
    s.dy+=Math.sin(t*30)*power*2*(1-t);
    if (!h.manual && (!this.sum || this.sum.start<h.start)) {
      s.amount=h.damage;
      s.damage=t;
      s.critical=false;
    }
  },

  // 剑身火星和沿刃跳动的火焰随挥剑旋转。
  flame(ctx,s) {
    if (s.combo<Config.combo.spark && !s.raise) return;
    ctx.save();
    ctx.strokeStyle='#d45018';
    ctx.lineWidth=2;
    ctx.shadowBlur=7;
    ctx.shadowColor='#ff8e00';
    for (let j=0;j<7;j++) {
      const x=148+j*8,y=67-j*6, k=(s.now/350+j*.37)%1;
      ctx.fillStyle=j%2?'#ffbd33':'#fa6728';
      if (s.combo>=Config.combo.flame || s.raise) {
        ctx.beginPath();
        ctx.moveTo(x-6,y);
        ctx.quadraticCurveTo(x-17,y-8,x-8,y-11-14*k);
        ctx.lineTo(x+5,y-3);
        ctx.fill();
      }
      ctx.fillRect(x-16*k,y-28*k,3,3);
    }
    ctx.restore();
  },

  // 两组正字逐笔写下；断开时各笔沿不同方向散落。
  tally(ctx,s,n,t=0) {
    const strokes=['M2 2L21 1','M12 2L11 22','M12 11L20 10','M4 12L5 22','M1 23L23 22'];
    ctx.save();
    ctx.translate(s.walk+44,4+52*t*t);
    const k=.62+n*.055;
    ctx.scale(k,k);
    ctx.globalAlpha=1-t;
    ctx.strokeStyle=n>=Config.combo.flame?'#e75813':'#513422';
    ctx.shadowColor='#ffb124';
    ctx.shadowBlur=n*1.3;
    ctx.lineWidth=3;
    for (let j=0;j<n;j++) {
      ctx.save();
      ctx.translate(Math.floor(j/5)*27+Math.sin(j*11+1)*23*t,j%3*t*14);
      ctx.rotate((j%2?1:-1)*t*2);
      ctx.stroke(new Path2D(strokes[j%5]));
      ctx.restore();
    }
    ctx.restore();
  },

  // 复用场景的镜头坐标，让红光、沙漏和护盾跟随角色。
  overlay(ctx,s) {
    const now=performance.now(),x=s.walk+90,y=78;
    ctx.save();
    if (Combo.count) this.tally(ctx,s,Combo.count);
    if (Combo.broken) {
      const t=(now-Combo.broken.start)/this.c.tallyMs;
      if (t<1) this.tally(ctx,s,Combo.broken.count,t);
    }
    const icon=(id,u,v,k,color)=>{
      ctx.save();
      ctx.translate(u,v);
      ctx.scale(k,k);
      ctx.translate(-24,-24);
      ctx.strokeStyle=color;
      ctx.lineWidth=3;
      ctx.stroke(new Path2D(this.paths[id]));
      ctx.restore();
    };
    if (Weapons.reflect) icon('reflect',x+47,y,1.18,'#257996');
    if (Weapons.fangs && Game.status!=='won' && Game.status!=='cleared') {
      icon('fang',x-52,y,.7,'#bb2124');
      ctx.font='bold 14px Arial';
      ctx.fillText(Weapons.fangs,x-42,y+15);
    }
    if (Weapons.stunned && !s.defeat && !s.death) {
      ctx.font='bold 16px Arial';
      ctx.fillText(Math.ceil((Weapons.until-Magic.now())/1000)+'s',304,30);
      for (let j=0;j<3;j++) ctx.fillText('✦',383+34*Math.cos(j*2+now/240),13+6*Math.sin(j*2+now/240));
    }
    if (this.castAt) {
      const t=(now-this.castAt.start)/this.c.totalMs;
      if (t<1) {
        if (this.castAt.id==='steal') {
          ctx.save();
          ctx.translate(390+(x-390)*t,65-45*Math.sin(t*Math.PI));
          ctx.rotate(t*6);
          ctx.stroke(new Path2D('M-12 -16H12Q12 -5 2 0Q12 6 12 16H-12Q-12 6 -2 0Q-12 -5 -12 -16Z'));
          ctx.restore();
        } else {
          ctx.globalAlpha=1-t;
          icon(this.castAt.id,x+45,y-46*t,1+t,'#b33421');
          ctx.globalAlpha=1;
        }
      }
    }
    this.reds=this.reds.filter(start=>now-start<this.c.burstMs);
    ctx.shadowColor=ctx.fillStyle='#d31421';
    ctx.shadowBlur=12;
    for (const start of this.reds) {
      const t=(now-start)/this.c.burstMs;
      ctx.beginPath();
      ctx.arc(390+(x-390)*t,70-43*Math.sin(t*Math.PI),6,0,Math.PI*2);
      ctx.fill();
    }
    if (this.sum) {
      const t=(now-this.sum.start)/this.c.totalMs;
      if (t<1) {
        ctx.shadowBlur=0;
        ctx.globalAlpha=Math.min(1,(1-t)*2);
        ctx.font='900 '+(34+Math.min(18,this.sum.damage)+10*Math.sin(Math.PI*Math.min(1,t*5)))+'px Arial';
        ctx.lineWidth=6;
        ctx.strokeStyle='#fffdf4';
        const label='−'+Number(this.sum.damage.toFixed(2));
        ctx.strokeText(label,246,69-t*37);
        ctx.fillText(label,246,69-t*37);
      }
    }
    ctx.restore();
  }
};
