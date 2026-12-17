// 只按本次指针来源切换操作，竖屏布局由样式表独立决定。
const TouchUI=(()=>{
  const $=s=>document.querySelector(s), c=Config.touch;
  const finger=e=>Config.simulateTouch || e.pointerType==='touch';
  const bar=document.createElement('nav');
  bar.id='aimBar';
  bar.hidden=true;
  bar.innerHTML='<button>发射</button><button>横 / 竖</button><button>取消</button>';
  $('#slots').after(bar);
  const [fire,rotate,cancel]=bar.children;
  let tapping=false, lastFinger=false, press, blocked=false, timer, linger, taught=false;
  const enabled=()=>document.body.classList.contains('touch');

  // 首次接触触屏后保留触摸文案。
  function enable(){
    if(enabled()) return;
    document.body.classList.add('touch');
    $('#intro>small').textContent='点格子，再点数字 · 长按道具看说明';
    // 手指用按钮选方向，说明不能再写靠近哪条边。
    Config.items.types.arrow.description='用“横 / 竖”按钮选一行或一列，最多填 4 格';
    syncBack();
  }

  // 第一次入包用同一张纸片提示，避免两张互相覆盖。
  function learn(i){
    if(!enabled() || taught) return false;
    try { if(!Save.debug && Config.storage.getItem('warrior-touch-guide')) return false; } catch {}
    try { if(!Save.debug) Config.storage.setItem('warrior-touch-guide','1'); } catch {}
    taught=true;
    Tips.learn($('#slots').children[i],'长按道具，可以看说明。',null,true);
    return true;
  }

  // 初次进入瞄准没有默认目标。
  function begin(a){
    if(!tapping) return;
    a.touch=true;
    bar.hidden=false;
    rotate.hidden=a.id!=='arrow';
    update(a);
  }
  function end(){
    bar.hidden=true;
  }
  function update(a){
    const double=a.id==='aim2' && new Set(Skills.empty().map(i=>Game.answer[i])).size>1;
    const ready=a.selected && a.digit!==a.first && Weapons.targets(a).length;
    const missing=double ? 2-Number(!!a.first)-Number(!!ready) : Number(!ready);
    fire.disabled=!!missing;
    fire.textContent=double && missing ? '还差 '+missing+' 个' : '发射';
    rotate.textContent=a.column?'横 / 【竖】':'【横】 / 竖';
  }
  rotate.onclick=()=>{
    const a=Weapons.aim;
    if(!a) return;
    a.column=!a.column;
    update(a);
    Weapons.preview();
  };
  fire.onclick=()=>{if(!fire.disabled) Weapons.fire();};
  cancel.onclick=()=>Weapons.cancel();

  // 拖动时只预览，松手后锁定双重准星的第一枚数字。
  function aimAt(e,p){
    const a=p.aim;
    if(a!==Weapons.aim || Game.status!=='playing') return;
    const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell,#keys button');
    if(!el) return;
    const i=Array.prototype.indexOf.call(el.parentNode.children,el);
    if(a.kind==='aim'){
      const d=el.parentNode.id==='keys' ? i+1 : Game.board[i];
      if(!d || d===a.first || !Weapons.targets({...a,digit:d}).length) return;
      a.digit=d;
    } else {
      if(el.parentNode.id!=='board') return;
      a.i=i;
    }
    a.selected=true;
    p.target=a.kind==='aim'?a.digit:a.i;
    Weapons.preview();
  }

  // 长按纸片复用鼠标说明，并按手指位置避让。
  function show(p){
    if(!p.el.isConnected || !p.el.dataset.tip) return;
    blocked=p.shown=true;
    const box=Tips.paper;
    box.textContent=p.el.dataset.tip.replace(/按\s*[QWERTDF]\s*使用/g,'点一下使用');
    Tips.open();
    const w=box.offsetWidth,h=box.offsetHeight;
    box.style.left=Math.max(6,Math.min(innerWidth-w-6,p.x-w/2))+'px';
    box.style.top=Math.max(6,Math.min(innerHeight-h-6,p.y>h+36?p.y-h-30:p.y+38))+'px';
  }

  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary) return;
    clearTimeout(timer);
    clearTimeout(linger);
    blocked=false;
    press=null;
    lastFinger=finger(e);
    if(!lastFinger) return;
    enable();
    document.querySelectorAll('.learnTip').forEach(el=>el.remove());
    const p=press={x:e.clientX,y:e.clientY,id:e.pointerId,el:e.target.closest('[data-tip]')};
    if(Weapons.aim && e.target.closest('#board,#keys')){
      blocked=true;
      const a=p.aim=Weapons.aim;
      if(!a.touch){
        tapping=true;
        begin(a);
        tapping=false;
      }
      if(a.selected) p.previous=a.kind==='aim'?a.digit:a.i;
      aimAt(e,p);
    } else if(p.el) timer=setTimeout(()=>show(p),c.hold);
  },true);

  document.addEventListener('pointermove',e=>{
    const p=press;
    if(!p || p.id!==e.pointerId) return;
    if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>c.drift){
      clearTimeout(timer);
      p.drag=true;
      if(p.el) blocked=true;
    }
    if(p.aim && p.drag) aimAt(e,p);
  },true);

  // 兼容触摸结束后浏览器合成的 click，避免穿透到新画面。
  function finish(e){
    const p=press;
    if(!p || p.id!==e.pointerId) return;
    press=null;
    clearTimeout(timer);
    if(p.shown) linger=setTimeout(Tips.hide,c.linger);
    const a=p.aim;
    if(!a || a!==Weapons.aim || e.type==='pointercancel' || p.target===undefined) return;
    if(!p.drag && p.previous===p.target && !fire.disabled) return Weapons.fire();
    if(a.id==='aim2' && !a.first && fire.disabled){
      a.first=a.digit;
      a.digit=0;
      Weapons.preview();
    }
  }
  document.addEventListener('pointerup',finish,true);
  document.addEventListener('pointercancel',finish,true);
  window.addEventListener('click',e=>{
    if(blocked && (e.detail || e.pointerType)){
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    tapping=finger(e) || (!e.pointerType && e.detail>0 && lastFinger);
    setTimeout(()=>{tapping=false;},0);
  },true);
  window.addEventListener('contextmenu',e=>{
    if(finger(e) || press || Config.phone.matches){
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);

  // 只维护一个临时历史条目，主动关面板时退回封面条目。
  let returning=false;
  const panel=()=>$('#soundPanel:not([hidden]),.archive[open],#journal[open]');
  function syncBack(){
    if(!enabled() || returning) return;
    const needed=panel() || $('#classic,#play:not([hidden])');
    if(needed && !history.state?.warrior) history.pushState({warrior:true},'');
    if(!needed && history.state?.warrior){
      returning=true;
      history.back();
    }
  }
  window.addEventListener('popstate',()=>{
    if(returning) returning=false;
    else if(enabled()){
      const el=panel();
      if(el?.id==='soundPanel') el.hidden=true;
      else if(el) el.close();
      else if($('#classic')) $('#classic .cTop button').click();
      else if(Save.inBattle()) Save.pause();
    }
    syncBack();
  });
  // 只监听界面根节点，避免在每帧重绘时扫描整棵 DOM。
  const observer=new MutationObserver(syncBack);
  observer.observe(document.body,{childList:true});
  for(const el of [$('#play'),$('#journal')]){
    observer.observe(el,{attributes:true,attributeFilter:['hidden','open']});
  }
  // 声音面板由主程序初始化时创建。
  function observeSound(){
    const sound=$('#soundPanel');
    if(sound) observer.observe(sound,{attributes:true,attributeFilter:['hidden']});
  }
  observeSound();
  document.addEventListener('DOMContentLoaded',observeSound);
  document.addEventListener('close',syncBack,true);
  document.addEventListener('toggle',syncBack,true);
  if(Config.simulateTouch || matchMedia('(pointer:coarse)').matches) enable();
  return {begin,end,update,learn,finger};
})();
