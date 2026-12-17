// 这里只保存显示状态，任何动画都不修改战斗数据。
const Hearts = {
  heroX:113,
  groups:[],
  fx:Config.hearts,

  // 独立顶层特效穿过弹窗，所有临时元素都不接收点击。
  effect(text,x,y,size,color,frames,duration,delay=0,style={}) {
    const el=document.createElement('span');
    el.className='heartFx';
    el.textContent=text;
    Object.assign(el.style,{position:'fixed',inset:'auto',left:x+'px',top:y+'px',
      translate:'-50% -50%',pointerEvents:'none',background:'transparent',border:'0',
      padding:'0',margin:'0',overflow:'visible',zIndex:2147483647,color,
      font:'bold '+size+'px/1 "Segoe UI Symbol",sans-serif',...style});
    el.popover='manual';
    document.body.append(el);
    el.showPopover?.();
    const a=el.animate(frames,{duration,delay,fill:'both'});
    a.onfinish=a.oncancel=()=>el.remove();
    return el;
  },

  // 取心形中心和实际字号。
  point(h) {
    const r=h.getBoundingClientRect(), s=getComputedStyle(h);
    return {x:r.left+r.width/2,y:r.top+r.height/2,size:parseFloat(s.fontSize),color:s.color};
  },

  // 满血治疗没有数值差，单独反馈这次尝试。
  full() {
    if(Game.hp===Game.maxHp) for(const h of document.querySelectorAll('#hearts span'))
      h.animate({transform:['none','translateY(-5px) scale(1.14)','none']},this.fx.flash);
  },

  // 普通盾和反弹盾共用格挡提示。
  block() {
    Sound.fx('护盾');
    const h=document.getElementById('hearts').children[Game.hp-1];
    if(!h) return;
    const {x,y,size}=this.point(h);
    this.effect('🛡︎',x,y,size*1.45,'#379bbf',{opacity:[0,1,1,0],
      transform:['scale(.3)','scale(1.2)','scale(1)','translate(-18px,16px) rotate(-30deg)']},
      this.fx.bounce,0,{textShadow:'0 0 4px white'});
  },

  // 数字向下飘，避免被窗口上边缘截断。
  number(p,gain) {
    this.effect(gain?'+1':'−1',p.x,p.y+p.size,18,gain?'#169952':'#d32b39',
      {opacity:[1,1,0],transform:['none','translateY(12px)','translateY(28px)']},
      this.fx.breakMs,0,{textShadow:'0 0 3px white'});
  },

  // 同一位置反向变化时立即撤销未落地的心。
  cancel(h) {
    clearTimeout(h.landing);
    h.trail?.forEach(el=>el.remove());
    h.trail=null;
    h.bounce?.cancel();
  },

  // 主心与三颗拖尾使用同一条抛物线。
  fly(h,delay) {
    Sound.fx('加心');
    const p=this.point(h), dialog=document.querySelector('dialog[open]');
    const r=(dialog||document.getElementById('battle')).getBoundingClientRect();
    const x=r.left+r.width*(dialog ? .5 : this.heroX/960), y=r.top+r.height*(dialog ? .5 : .44);
    const frames=[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.35)',offset:.12}];
    for(let i=0;i<=16;i++){
      const t=i/16, dx=(p.x-x)*t, dy=(p.y-y)*t-2*(y-p.y)*t*(1-t);
      frames.push({offset:.2+.8*t,transform:'translate('+dx+'px,'+dy+'px) scale('+(1-.4*t)+')'});
    }
    h.textContent='♡';
    h.trail=[1,.55,.36,.23].map((k,i)=>this.effect('♥',x,y,p.size*1.65*k,p.color,
      frames,this.fx.flight,delay+i*34,{filter:'drop-shadow(0 0 2px white)'}));
    h.landing=setTimeout(()=>{
      Sound.fx('补心');
      h.textContent='♥';
      h.bounce=h.animate({transform:['scale(1.8)','scale(.85)','scale(1.28)','scale(1)'],
        color:['white',p.color,p.color,p.color]},this.fx.bounce);
      this.number(p,true);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        this.effect('•',p.x,p.y,15,p.color,{opacity:[1,0],
          transform:['none','translate('+Math.cos(a)*34+'px,'+Math.sin(a)*34+'px)']},this.fx.bounce);
      }
    },delay+this.fx.flight);
  },

  // 两片沿同一锯齿裂口分开落下。
  split(h) {
    Sound.fx('扣心');
    const p=this.point(h);
    this.number(p,false);
    for(const d of [-1,1]){
      const side=d<0?'0%':'100%';
      this.effect('♥',p.x,p.y,p.size,p.color,{opacity:[1,1,1,1,0],
        transform:['translateX(-3px)','translateX(4px)','translateX(-2px)',
          'translate('+d*6+'px,9px) rotate('+d*20+'deg)',
          'translate('+d*17+'px,54px) rotate('+d*50+'deg)']},this.fx.breakMs,0,
        {fontWeight:'normal',clipPath:'polygon('+side+' 0,55% 0,44% 49%,58% 54%,44% 100%,'+side+' 100%)'});
    }
  },

  // 多颗同时损失时只震一次。公主受伤只震她头顶的心，不闪红屏。
  hit(bar,n,pink) {
    const dx=n>1?7:3;
    (pink?bar:bar.parentElement).animate({transform:[0,-dx,dx,-dx/2,0].map(x=>'translateX('+x+'px)')},this.fx.flash);
    if(pink) return;
    this.effect('',innerWidth/2,innerHeight/2,1,'transparent',{opacity:[0,1,0]},this.fx.flash,0,
      {width:'100vw',height:'100vh',boxShadow:'inset 0 0 65px #870015aa'});
  },

  // 低血量持续提醒，回血或重开后清除。
  danger(h) {
    if(h===this.last) return;
    this.last=h;
    this.beat?.cancel();
    this.glow?.remove();
    if(!h) return;
    this.beat=h.animate({scale:[1,1.23,1,1.16,1,1,1,1,1].map(String)},
      {duration:this.fx.pulse,iterations:Infinity});
    const el=this.glow=document.createElement('span');
    el.style.cssText='position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 52px #c313273b;z-index:10';
    document.getElementById('play').append(el);
    el.animate({opacity:[.15,.8,.15]},{duration:this.fx.pulse*2,iterations:Infinity});
  },

  // 勇士的红心在信息栏，公主的粉心在她头顶，各自复用节点。
  sync(bar,reset) {
    const s=Game.story, pink=s.princess==='救了'?s.princessMax:0, bars=[bar,document.getElementById('princessHp')];
    if(reset){
      this.danger(null);
      for(const b of bars){
        for(const h of b.children) this.cancel(h);
        b.replaceChildren();
      }
      document.querySelectorAll('.heartFx').forEach(el=>el.remove());
      this.groups=[];
    }
    const lost=[0,0];
    let gained=0;
    bar.classList.toggle('compact',Game.maxHp>Config.maxHp);
    const actions=[];
    for(const [k,max,hp] of [[0,Game.maxHp,Game.hp],[1,pink,pink?s.princessHp:0]]){
      const old=this.groups[k]||{hp,max,nodes:[]}, nodes=old.nodes;
      while(nodes.length>max){
        const h=nodes.pop(), p=this.point(h);
        this.cancel(h);
        this.effect(h.textContent,p.x,p.y,p.size,p.color,{opacity:[1,0],scale:['1','.45']},this.fx.bounce);
        h.remove();
      }
      for(let i=0;i<max;i++){
        let h=nodes[i];
        if(!h){
          h=nodes[i]=document.createElement('span');
          if(k) h.className='pink';
          bars[k].append(h);
          h.textContent=i<hp?'♥':'♡';
        }
        if(k) Tips.set(h,'公主的生命','轮流承受填错伤害',hp+' / '+max);
        const added=i>=old.max;
        if(added) h.animate({clipPath:['inset(0 100% 0 0)','inset(0)']},this.fx.flash);
        if(i<hp && i>=old.hp){
          this.cancel(h);
          actions.push(()=>this.fly(h,gained++*this.fx.gap));
        } else if(i>=hp && i<old.hp){
          this.cancel(h);
          h.textContent='♡';
          if(!this.draining){
            lost[k]++;
            actions.push(()=>this.split(h));
          }
        }
      }
      this.groups[k]={hp,max,nodes};
    }
    actions.forEach(run=>run());
    lost.forEach((n,k)=>{ if(n) this.hit(bars[k],n,k); });
    this.danger(Game.hp===1?bar.firstElementChild:null);
  }
};
