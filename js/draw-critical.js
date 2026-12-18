// 演出用武器时钟，状态用关卡时钟。剑尖以实际绘制矩阵定位，兼容 Boss 镜头。
const CriticalArt=(()=>{
  const c=Config.surge;
  let sky,veil,edge,meter,flash,tip,hit=-Infinity,beat=-1,paused=[];
  function begin(){
    clear();
    paused=document.getAnimations().filter(a=>a.playState==='running');
    paused.forEach(a=>a.pause());
    veil=Feedback.layer('z-index:9996;background:#100a24');
    Sound.fx('心跳');
  }
  function end(){
    paused.forEach(a=>{if(a.playState==='paused') a.play();});
    paused=[];
    veil?.remove();
    flash?.remove();
    sky?.remove();
    sky=veil=flash=null;
    Feedback.finish();
  }
  function clear(){
    end();
    edge?.remove();
    meter?.remove();
    edge=meter=null;
    beat=-1;
    hit=-Infinity;
  }
  function strike(){ hit=performance.now(); }
  function border(now,strength){
    if(!edge){
      edge=Feedback.layer('filter:drop-shadow(0 0 5px gold)');
      edge.innerHTML='<svg width="100%" height="100%" viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none" stroke-linejoin="round"><path stroke="#ffad17" stroke-width="8"/><path stroke="#fffbd2" stroke-width="3"/></svg>';
    }
    if(beat!==Math.floor(now/70)){
      beat=Math.floor(now/70);
      const d=Feedback.arc();
      edge.querySelectorAll('path').forEach(p=>p.setAttribute('d',d));
    }
    edge.style.opacity=strength*(.89+.11*Math.cos(now/27));
  }
  function status(now,left){
    if(!left){
      if(edge){
        const old=edge;
        old.animate({opacity:[.7,0],scale:[1,1.05]},190).onfinish=()=>old.remove();
        edge=null;
        beat=-1;
        Sound.fx('啪');
      }
      meter?.remove();
      meter=null;
      return;
    }
    border(now,.46);
    if(!meter){
      meter=Feedback.layer('inset:auto;translate:-50% 0;background:#302216;color:#ffe56a;font:bold 12px/14px sans-serif;text-align:center;width:104px;border-radius:6px;overflow:hidden');
      meter.innerHTML='⚡ 暴击状态<div style="height:3px;background:#ffc430;transform-origin:left"></div>';
    }
    const r=document.getElementById('time').getBoundingClientRect();
    meter.style.left=(r.left+r.width/2)+'px';
    meter.style.top=(r.bottom+1)+'px';
    meter.firstElementChild.style.scale=left/c.duration+' 1';
  }
  function pose(s,now){
    const f=Weapons.volley, cue=f?.cue;
    if(!cue?.desktop){
      if(!Combo.left && !edge && !meter) return;
      status(now,Combo.left);
      if(Combo.left){
        s.electric=now;
        s.zap=now-hit<175;
      }
      return;
    }
    if(!veil) begin();
    const t=Math.max(0,now-f.start-cue.at), b=t-c.charge;
    const fade=Math.max(0,(b-c.burst)/c.after);
    s.electric=now;
    s.lift=Math.min(1,t/c.charge)* (1-fade);
    s.raise=false;
    s.brace=s.dx=s.dy=s.enemyX=s.hop=0;
    s.tilt=0;
    delete s.damage;
    veil.style.opacity=.55*Math.min(1,t/155)*(1-Math.min(1,fade*2))*(b<0?1:.52);
    if(b<0) return;
    if(!edge){
      Feedback.critical(true);
      flash=Feedback.layer('z-index:9999;backdrop-filter:grayscale(1) invert(1) contrast(2)');
    }
    if(b>=c.burst) sky?.remove();
    if(b>=c.invert) flash?.remove();
    border(now,1-.54*fade);
    const kick=Math.min(1,b/65)*(1-fade)**3;
    s.enemyX=32*kick;
    s.tilt=.42*kick;
    s.hop=-10*kick;
    s.burst=b;
    s.big=cue.damage;
  }
  function bolt(ctx,x,y,u,v,w){
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x,y);
    for(let i=1;i<9;i++){
      const j=(Math.random()-.5)*w*4;
      ctx.lineTo(x+(u-x)*i/9+j,y+(v-y)*i/9-j*.6);
    }
    ctx.lineTo(u,v);
    ctx.shadowColor='#ffb000';
    ctx.shadowBlur=10;
    ctx.strokeStyle='#ffb400';
    ctx.lineWidth=w;
    ctx.stroke();
    ctx.strokeStyle='#ffffed';
    ctx.lineWidth=w*.44;
    ctx.stroke();
    ctx.restore();
  }
  function blade(ctx,s){
    const long=s.gear?.weapon===Config.gear.weapon[1];
    const x=long?216:206,y=long?23:30;
    tip=new DOMPoint(x,y).matrixTransform(ctx.getTransform());
    bolt(ctx,145,69,x,y,3);
    for(let i=0;i<5;i++){
      const a=i*1.26+s.electric/90;
      bolt(ctx,x,y,x+12*Math.cos(a),y+12*Math.sin(a),1.6);
    }
  }
  function paint(ctx,s){
    const b=s.burst,x=385+s.enemyX,y=59+s.hop+(s.hover||0);
    if(s.zap) bolt(ctx,x-25,-90,x,y,4);
    if(b===undefined) return;
    ctx.save();
    if(b<c.burst && tip){
      const p=tip.matrixTransform(ctx.getTransform().inverse());
      if(!sky){
        sky=Feedback.layer('z-index:9997');
        sky.innerHTML='<canvas></canvas>';
      }
      const r=ctx.canvas.getBoundingClientRect(), canvas=sky.firstChild;
      canvas.width=innerWidth;
      canvas.height=Math.ceil(r.bottom);
      const tx=r.left+tip.x*r.width/ctx.canvas.width, ty=r.top+tip.y*r.height/ctx.canvas.height;
      bolt(canvas.getContext('2d'),tx-40,-5,tx,ty,9);
      bolt(ctx,p.x,p.y,x,y,9);
    }
    if(b>=c.burst){
      const f=(b-c.burst)/c.after;
      ctx.fillStyle='#38251f';
      ctx.globalAlpha=.8*(1-f*f);
      ctx.fill(new Path2D('M300 123l38 -5 -9 -4 32 5 21 -4 -8 5 39 4 -56 3z'));
      for(let i=0;i<7;i++){
        const k=(f+i/7)%1;
        ctx.globalAlpha=.46*(1-k)*(1-f);
        ctx.beginPath();
        ctx.arc(353+Math.sin(i*4+k*5)*15,119-k*55,4+9*k,0,7);
        ctx.fill();
      }
    }
    ctx.globalAlpha=Math.max(0,1-Math.max(0,b-460)/350);
    ctx.font='bold '+(2.5*(22+Math.min(14,s.big*2)))+'px Arial';
    ctx.textAlign='center';
    ctx.lineWidth=6;
    ctx.strokeStyle='#1c130c';
    ctx.fillStyle='#ffda35';
    const label=s.big?'-'+s.big:'铛', top=79-32*Math.sin(Math.min(1,b/360)*1.57);
    ctx.strokeText(label,374,top,183);
    ctx.fillText(label,374,top,183);
    ctx.restore();
  }
  return {begin,end,clear,strike,pose,blade,paint};
})();
