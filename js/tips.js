// 原生顶层纸片可覆盖模态框。用指针坐标命中禁用按钮，纸片本身不接收点击。
const Tips = (() => {
  const paper = document.createElement('aside');
  paper.id = 'paperTip';
  paper.popover = 'manual';
  // iOS 16 没有 popover，用 hidden 控制显示。
  const native = !!paper.showPopover;
  paper.hidden = !native;
  let opened = false;
  function open() {
    if (native && !opened) paper.showPopover();
    paper.hidden = false;
    opened = true;
  }
  document.body.append(paper);
  let target, timer, x, y;

  // 第一行是名字，加粗显示。
  function fill(el,text) {
    const [title,...rest] = text.split('\n'), b = document.createElement('b');
    b.textContent = title;
    el.replaceChildren(b,rest.length ? '\n'+rest.join('\n') : '');
    Demo.tip(el,title);
  }

  // 内容变化或图标被移走时立即收起。
  function hide() {
    clearTimeout(timer);
    target = null;
    if (!opened) return;
    opened = false;
    if (native) paper.hidePopover();
    else paper.hidden = true;
  }

  // 空槽清掉上一个物品的说明，保留数字本身的可访问名称。
  function set(el,...lines) {
    const text = lines.filter(Boolean).join('\n');
    if ((el.dataset.tip || '')===text) return;
    if (target===el) hide();
    if (text) {
      el.dataset.tip = text;
      el.setAttribute('aria-label',text.replaceAll('\n','，'));
    } else {
      delete el.dataset.tip;
      el.removeAttribute('aria-label');
    }
  }

  // 在四个方向中优先选不挡棋盘的位置。
  function place(anchor=target,box=paper) {
    const r = anchor.getBoundingClientRect(), b = document.getElementById('board').getBoundingClientRect();
    const w = box.offsetWidth, h = box.offsetHeight;
    const cx = Math.max(4,Math.min(innerWidth-w-4,r.left+(r.width-w)/2));
    const cy = Math.max(4,Math.min(innerHeight-h-4,r.top+(r.height-h)/2));
    const fits = [[cx,r.top-h-9],[cx,r.bottom+9],[r.left-w-9,cy],[r.right+9,cy]]
      .filter(([u,v])=>u>=0 && v>=0 && u+w<=innerWidth && v+h<=innerHeight);
    const [left,top] = fits.find(([u,v])=>u+w<=b.left||u>=b.right||v+h<=b.top||v>=b.bottom)
      || fits[0] || [cx,cy];
    box.style.left = left+'px';
    box.style.top = top+'px';
  }

  // 用同一个循环检测静止鼠标下方的售卖、替换和移动。
  function check() {
    if (!target) return;
    if (!target.isConnected || !target.contains(document.elementFromPoint(x,y))) return hide();
    place();
    requestAnimationFrame(check);
  }

  document.addEventListener('pointermove',e=>{
    if (Config.simulateTouch || e.pointerType==='touch') return;
    x=e.clientX;
    y=e.clientY;
    const el = document.elementFromPoint(x,y)?.closest('[data-tip]');
    if (target===el) return;
    hide();
    if (!el) return;
    target=el;
    timer=setTimeout(()=>{
      fill(paper,el.dataset.tip);
      open();
      check();
    },Config.tipDelay);
  },true);
  document.addEventListener('pointerout',e=>{
    if (target && !target.contains(e.relatedTarget)) hide();
  },true);
  document.addEventListener('pointerdown',hide,true);
  document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch') hide();});
  window.addEventListener('blur',hide);

  // Canvas 的护盾随勇士移动，按实际变换矩阵定位透明命中区。
  const rim=document.createElement('span');
  document.querySelector('.scene').append(rim);
  rim.style.cssText='position:absolute;border-radius:50%';
  function shield(ctx,visible) {
    rim.hidden=!visible;
    if(!visible) return;
    const canvas=ctx.canvas, m=ctx.getTransform(), k=canvas.clientWidth/canvas.width;
    const size=44*m.a*k, ky=canvas.clientHeight/canvas.height;
    Object.assign(rim.style,{left:canvas.offsetLeft+m.e*k-size/2+'px',top:canvas.offsetTop+m.f*ky-size/2+'px',
      width:size+'px',height:size+'px'});
    set(rim,'护盾','抵挡填错伤害','剩余 '+Game.shielded+' 层');
  }
  // 自动说明独立于鼠标提示，继续使用纸片的样式和摆放算法。
  function learn(button,item,key,guide=false) {
    const note=paper.cloneNode(false);
    note.removeAttribute('id');
    note.className=guide?'learnTip touchGuide':'learnTip';
    fill(note,typeof item==='string' ? item : [item.name,item.description,document.body.classList.contains('touch') ? '点一下使用' : '按 '+key+' 使用'].join('\n'));
    document.body.append(note);
    requestAnimationFrame(()=>{
      if (!note.isConnected) return;
      note.hidden = false;
      note.showPopover?.();
      place(button,note);
      setTimeout(()=>note.remove(),Config.weapons.noticeMs);
    });
  }
  return {set,shield,learn,fill,paper,open,hide};
})();
