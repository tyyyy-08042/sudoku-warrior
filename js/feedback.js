const Feedback = (() => {
  const c=Config.feedback, time=document.getElementById('time');
  let shade, pulse, last, scene, tone;
  // 只在秒数变化时触发一次跳动，冻结时停住当前帧。
  function clock() {
    const active=['playing','weapon','magic'].includes(Game.status);
    const n=active ? Game.seconds : Infinity;
    const stop=!!(Magic.pause || Magic.lesson || Game.status!=='playing');
    if (n!==last) {
      last=n;
      time.style.scale=n<=c.warn ? c.scale : '';
      time.classList.toggle('urgent',n<=c.warn);
      if (n<=c.danger && !shade) {
        shade=layer('box-shadow:inset 0 0 12vmin 2vmin rgba(175,0,0,'+c.shade+');transition:opacity .5s');
      } else if (n>c.danger && shade) {
        const old=shade;
        old.style.transition='opacity '+c.fade+'ms';
        old.style.opacity=0;
        setTimeout(()=>old.remove(),c.fade);
        shade=null;
      }
      pulse?.cancel();
      if (n<=c.warn && !stop) pulse=time.animate(
        {transform:['scale(1)','scale('+(shade?1.23:1.12)+')','scale(1)']},250);
    }
    if (pulse?.playState==='running' && stop) pulse.pause();
    else if (pulse?.playState==='paused' && !stop) pulse.play();
    if (shade && !stop) {
      const phase=Math.max(0,(n*1000-Game.deadline+Date.now())/1000);
      shade.style.transition='none';
      shade.style.opacity=.38+.62*Math.exp(-phase*5);
    }
  }
  // 特效均不参与布局和命中测试。
  function layer(style) {
    const el=document.createElement('div');
    el.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9998;'+style;
    el.setAttribute('aria-hidden','true');
    document.body.append(el);
    return el;
  }
  function shake(px) {
    document.querySelector('main').animate([0,-1,.8,-.65,.48,-.26,.11,0].map(k=>({
      translate:px*k+'px '+Math.sin(k*5)*px*.48+'px'
    })),310);
  }
  function finish() {
    scene?.remove();
    scene=null;
    tone?.cancel();
  }
  function clear() {
    finish();
    CriticalArt.clear();
    shade?.remove();
    shade=null;
    pulse?.cancel();
    last=null;
    time.classList.remove('urgent');
    time.style.scale='';
  }
  // 沿屏幕四边走一圈锯齿电弧，偶尔向内劈出短叉。
  function arc() {
    const W=1000,H=600,m=14,pts=[[m,m],[W-m,m],[W-m,H-m],[m,H-m],[m,m]];
    let d='';
    for (let k=0;k<4;k++) {
      const [ax,ay]=pts[k],[bx,by]=pts[k+1],len=Math.hypot(bx-ax,by-ay),n=Math.round(len/34);
      const nx=(ay-by)/len, ny=(bx-ax)/len;
      d+=(k?' L':'M')+ax+' '+ay;
      for (let i=1;i<n;i++) {
        const t=i/n, w=(Math.random()-.5)*22, x=ax+(bx-ax)*t+nx*w, y=ay+(by-ay)*t+ny*w;
        d+=' L'+x.toFixed(1)+' '+y.toFixed(1);
        if (Math.random()<.12) d+=' l'+(nx*30+(Math.random()-.5)*24).toFixed(1)+' '+(ny*30+(Math.random()-.5)*24).toFixed(1)+' M'+x.toFixed(1)+' '+y.toFixed(1);
      }
    }
    return d+' L'+m+' '+m;
  }
  // 用双层笔触画出折返的主闪电和分叉。
  function critical(desktop=false) {
    finish();
    shake(desktop?26:16);
    const el=scene=layer('display:grid;place-items:center;background:#23122f40;overflow:hidden');
    if (!desktop) el.animate({opacity:[1,.9,1,.92,1,1,0],offset:[0,.24,.32,.45,.56,.78,1]},c.critical);
    const stage=document.getElementById('battle').getBoundingClientRect();
    el.style.setProperty('--critY',Math.max(8,stage.top+4)+'px');
    let paths='';
    // 闪电只劈在棋盘两侧，不挡住要看的格子。
    const box=document.getElementById('board').getBoundingClientRect();
    const L=Math.max(0,box.left/innerWidth*1000), R=Math.min(1000,box.right/innerWidth*1000);
    const lanes=[[L*.3,L],[L*.62,L],[R+(1000-R)*.38,1000-R],[R+(1000-R)*.7,1000-R]];
    for (const [cx,room] of lanes) {
      const swing=Math.max(6,Math.min(52,room*.22));
      let x=cx, d='M'+x+' -10';
      for (let i=1;i<=14;i++) {
        x=cx+(i%2?-1:1)*(swing*.25+Math.random()*swing);
        const y=i*46;
        d+=' L'+x+' '+y;
        if (i%4===0 && room>120) d+='l'+(cx<L?40:-40)+' 16 -14 5 '+(cx<L?38:-38)+' 47 M'+x+' '+y;
      }
      if (desktop) {
        const id='sideBolt'+paths.length;
        paths+='<clipPath id="'+id+'"><rect x="'+(cx<L?0:R+30)+'" width="'+Math.max(0,room-30)+'" height="600"/></clipPath><g clip-path="url(#'+id+')">';
      }
      paths+='<path d="'+d+'" stroke="#faab18" stroke-width="12"/><path d="'+d+'" stroke="#fffde4" stroke-width="5"/>';
      if (desktop) paths+='</g>';
    }
    const edge='<svg viewBox="0 0 1000 600" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 7px gold)" fill="none" stroke-linejoin="round" stroke-linecap="round"><path stroke="#faab18" stroke-width="9" vector-effect="non-scaling-stroke"/><path stroke="#fffde4" stroke-width="3.5" vector-effect="non-scaling-stroke"/></svg>';
    el.innerHTML='<svg viewBox="0 0 1000 600" preserveAspectRatio="none" style="position:absolute;width:100%;height:100%;filter:drop-shadow(0 0 9px gold)" fill="none" stroke-linejoin="round">'+paths+'</svg><strong style="position:absolute;left:50%;top:var(--critY);translate:-50% 0;font:bold min(6vw,7vh) var(--hand),cursive;color:#ffde42;-webkit-text-stroke:.09em #201616;paint-order:stroke fill;text-shadow:0 .06em #170e08;white-space:nowrap">暴击时刻</strong><i style="position:absolute;inset:0;background:white;opacity:0"></i>'+edge;
    const chord=Weapons.volley?.cue?.chord;
    if(chord){
      // 与共鸣共用一条标题，右侧给怪物血条留出空间。
      const title=el.querySelector('strong');
      title.textContent=chord.split(' · ')[0]+' · 十连击';
      title.style.left=(stage.left+stage.width*.32)+'px';
      title.style.fontSize=Math.min(30,stage.width*.05)+'px';
    }
    if (desktop) {
      el.style.background='none';
      el.lastChild.remove();
      el.children[1].style.fontSize='min(3vw,4vh)';
      el.firstChild.animate({opacity:[1,.85,0]}, {duration:Config.surge.burst,fill:'forwards'});
      Sound.fx('反弹盾');
      return;
    }
    // 边框电弧每 70 毫秒换一次形状，看起来在噼啪闪动。
    const frame=el.lastChild.querySelectorAll('path'), zap=()=>{ const d=arc(); frame.forEach(p=>p.setAttribute('d',d)); };
    zap();
    const crackle=setInterval(()=>{ if (!el.isConnected) return clearInterval(crackle); zap(); },70);
    el.children[2].animate({opacity:[1,0]},80);
    el.firstChild.animate({clipPath:['inset(0 0 100%)','inset(0)']},{duration:230,delay:60,fill:'backwards'});
    el.children[1].animate({transform:['scale(1.6)','scale(.92)','scale(1)'],opacity:[0,1,1]},{delay:120,duration:260,fill:'both'});
    tone=el.animate([{},{}],120);
    tone.onfinish=()=>{ if (scene===el) Sound.fx('反弹盾'); };
  }
  function center(el) {
    const r=el.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2];
  }
  // 从实际格子飞向表头，扣时已由怪物逻辑完成。
  function blast(i,loss) {
    const [x,y]=center(document.getElementById('board').children[i]), [tx,ty]=center(time);
    shake(12);
    Sound.fx('炸弹');
    const flash=layer('background:#ff7400');
    flash.animate({opacity:[.55,0]},300).onfinish=()=>flash.remove();
    const cloud=layer('width:260px;height:260px;left:'+(x-130)+'px;top:'+(y-130)+'px');
    let smoke='',fire='';
    for (let j=0;j<13;j++) {
      const a=j*6.283/13;
      smoke+='<circle cx="'+(130+77*Math.cos(a))+'" cy="'+(130+70*Math.sin(a))+'" r="'+(28+j%3*7)+'" fill="#393330" stroke="#181310" stroke-width="5"/>';
    }
    for (const [r,color] of [[126,'#fa4713'],[90,'#ffc322'],[56,'#fffbdc']]) {
      let points='';
      for (let j=0;j<32;j++) {
        const a=j*Math.PI/16, l=r*(j%2?.42:.78+Math.random()*.22);
        points+=(130+l*Math.cos(a))+','+(130+l*Math.sin(a))+' ';
      }
      fire+='<polygon points="'+points+'" fill="'+color+'" stroke="#391d10" stroke-width="3"/>';
    }
    cloud.innerHTML='<svg width="260" height="260">'+smoke+fire+'</svg>';
    cloud.animate({transform:['scale(.25)','scale(1.1)','translateY(-35px) scale(.95)'],opacity:[1,1,0],offset:[0,.25,1]},680).onfinish=()=>cloud.remove();
    if (!loss) return;
    const tag=layer('inset:auto;left:'+x+'px;top:'+y+'px;font:bold 54px var(--hand),sans-serif;color:#dc1717;-webkit-text-stroke:7px white;paint-order:stroke fill;white-space:nowrap');
    tag.textContent='−'+loss+' 秒';
    tag.animate({transform:['translate(-50%,-50%) scale(1.2)','translate(-50%,-110%)','translate(-50%,-50%) translate('+(tx-x)+'px,'+(ty-y)+'px) scale(.65)'],offset:[0,.42,1]},{duration:790,easing:'ease-in'}).onfinish=()=>{
      tag.remove();
      time.animate({translate:['0 0','-7px 6px','6px -4px','0 0'],color:['red','#ff3d08','red',getComputedStyle(time).color],textShadow:['0 0 14px red','none']},300);
    };
  }
  // 最后一帧烧格消失后独立散烟。
  function smoke(i) {
    const [x,y]=center(document.getElementById('board').children[i]);
    const el=layer('inset:auto;left:'+x+'px;top:'+y+'px');
    el.innerHTML='<svg width="24" height="48"><path d="M12 48Q-6 37 12 25T9 2" fill="none" stroke="#4b4541" stroke-width="4"/></svg>';
    el.animate({transform:['translate(-12px,-42px)','translate(-5px,-84px) scale(1.4)'],opacity:[.8,0]},650).onfinish=()=>el.remove();
  }
  return {arc,layer,shake,clock,clear,critical,finish,blast,smoke};
})();
