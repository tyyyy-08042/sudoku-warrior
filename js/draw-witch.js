// 两个路边事件共用可中断的画布与原生按钮。
const WitchArt = {
  panel(title,text) {
    const el=document.createElement('dialog');
    el.className='fortune';
    el.innerHTML='<h2></h2><canvas width="1280" height="640"></canvas><p></p><b></b><div></div>';
    el.querySelector('h2').textContent=title;
    const canvas=el.querySelector('canvas'), ctx=canvas.getContext('2d'), row=el.querySelector('div');
    document.body.append(el);
    el.oncancel=e=>e.preventDefault();
    const d={el,canvas,ctx,
      clear(){row.replaceChildren();},
      say(line,detail=''){
        el.querySelector('p').textContent=line;
        el.querySelector('b').textContent=detail;
        UI.rebuildHearts();ShopArt.wallet();
      },
      button(label,click,hint,disabled=false){
        const b=document.createElement('button');
        b.textContent=label;
        if(hint) b.append(Object.assign(document.createElement('small'),{textContent:hint}));
        b.disabled=disabled;
        b.onclick=e=>{e.stopPropagation();if(b.isConnected)click();};
        row.append(b);
      },
      close(){el.close();el.remove();},
      // 只保留一个正在播放的片段，跳过也执行最后一帧。
      animate(ms,update){
        return new Promise(resolve=>{
          const start=performance.now();
          d.skip=()=>{update(1,ms);d.step=d.skip=null;resolve();};
          d.step=t=>t-start>=ms?d.skip():update(Math.max(0,t-start)/ms,Math.max(0,t-start));
        });
      }
    };
    d.say(text);
    el.showModal();
    function frame(t){
      if(!el.isConnected) return;
      d.step?.(t);
      ctx.setTransform(2,0,0,2,0,0);
      ctx.clearRect(0,0,640,320);
      ctx.lineJoin=ctx.lineCap='round';
      d.paint?.(t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return d;
  },
  // 局部坐标隔离，避免把颜色或缩放带给战斗画布。
  pen(c){
    const ink='#211f1b';
    function at(x,y,k,fn,a=0){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);fn();c.restore();}
    function path(d,w=3,fill,line=ink){
      const p=new Path2D(d);
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(w){c.lineWidth=w;c.strokeStyle=line;c.stroke(p);}
    }
    function oval(x,y,r,h,fill,line=ink){
      c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);
      if(fill){c.fillStyle=fill;c.fill();}
      if(line){c.strokeStyle=line;c.lineWidth=2;c.stroke();}
    }
    return {at,path,oval};
  },
  // 绷带和眼罩共用尺度，画在装备之后。
  wrap(c,x,y,k){
    const {at,path}=this.pen(c);
    at(x,y,k,()=>path('M-8 -6H8V6H-8ZM-8 -3L8 2M-8 1L6 6',2,'#fffdf5'),.45);
  },
  patch(c,x,y,k){
    const {at,path,oval}=this.pen(c);
    at(x,y,k,()=>{path('M-28 -7L0 0L14 -8',2);oval(0,0,7,6,'#211f1b');});
  },
  // 小插图里的勇士也跟随本局外观。
  traveler(c,x,y,k,s,closed=false){
    const {path,oval,at}=this.pen(c);
    at(x,y,k,()=>{
      if(!s.shadow) oval(0,1,27,4,'#2224',null);
      path('M0 -65L0 -29L17 0M0 -56L23 -39L31 -45',5);
      path(s.foot?'M0 -29L-9 -18':'M0 -29L-18 0',5);
      if(s.foot) path('M-9 -17L-10 0M-13 -1H-7M-15 -19L-5 -15M-14 -23L-4 -19',3);
      path(s.hand?'M0 -56L-9 -48M-13 -51L-6 -44M-10 -54L-3 -47':'M0 -56L-21 -36',5);
      if(s.hand && Game.gear?.shield) at(-59,-107,.72,()=>GearArt.shield(c,Game.gear.shield));
      path('M-13 -84Q-30 -96 -41 -83L-15 -78L-40 -70L-12 -75Z',2,'#222');
      oval(0,-78,19,19,'#fffdf5');
      path('M-18 -82L18 -87M-18 -78L18 -83',2);
      path(closed?'M2 -74H8M11 -75H16':'M6 -76V-72M14 -77V-73',3);
      if(s.eye){oval(5,-75,5,5,'#222');path('M-13 -87L7 -75L16 -83',2);}
      path('M25 -47L38 -39M30 -42L45 -71L44 -81L36 -75L27 -43Z',2,'#fff');
    });
  },
  // 百分比累计角度，指针固定在十二点方向。
  sectors(){
    let p=0;
    return Object.entries(Config.witch.odds).map(([id,n])=>{
      const a=p*Math.PI/50,b=(p+=n)*Math.PI/50;
      return {id,a,b,mid:(a+b)/2};
    });
  },
  wheel(c,angle){
    const {path,at,oval}=this.pen(c);
    const names=['糖罐','金牙','玻璃瓶','断手','断脚','眼睛','影子','死'];
    const icons=['M-9 -8H9V10H-9ZM-10 -12H10M-4 0L0 5L5 -2',
      'M-10 -8Q-8 -14 0 -9Q14 -15 10 0L6 12L0 2L-6 12Z',
      'M-5 -12H5V-4Q20 12 0 12Q-20 12 -5 -4ZM-6 -8H6M-7 4H7',
      'M-6 11L-13 -2L-7 1V-10L-3 -4V-13L2 -5L5 -12L6 -2L11 -7L6 11ZM-6 7H6',
      'M-4 -12H6V2L14 6V11H-6ZM-5 -5H5M-5 -1H5',
      'M-15 0Q0 -18 15 0Q0 18 -15 0ZM-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0',
      'M-12 10Q-8 -18 5 -10L13 9L5 5L0 11L-5 6Z'];
    oval(0,0,139,139,'#ede7d9');
    oval(0,0,135,135,'#222');
    this.sectors().forEach(({a,b,mid},i)=>{
      c.beginPath();c.moveTo(0,0);c.arc(0,0,131,a+angle-Math.PI/2,b+angle-Math.PI/2);c.closePath();
      c.fillStyle=['#862f39','#205549','#50345d','#89323b','#21584c','#583460','#215549','#070708'][i];
      c.fill();c.lineWidth=2;c.strokeStyle='#efe8d9';c.stroke();
      const theta=angle+mid;
      at(Math.sin(theta)*93,-Math.cos(theta)*93,1,()=>{
        c.fillStyle='#fff9e8';c.textAlign='center';c.font=i===7?'bold 31px ' + Config.handFont + ',serif':'bold 17px Microsoft YaHei';
        if(icons[i]) at(0,-12,1,()=>path(icons[i],2,null,'#fff9e8'));
        c.fillText(names[i],0,i===7?10:18);
      });
    });
    oval(0,0,19,19,'#f8f4e9');oval(0,0,7,7,'#25221d');
    path('M-5 -137Q-22 -145 -10 -153Q0 -156 1 -148Q13 -160 16 -146L6 -137L0 -111Z',3,'#fffdf5');
  },
  // 驼背、尖鼻与空空的嘴；战败时帽子滑到一旁。
  hag(c,t,drop=0,chew=0,warn=false){
    const {path,oval,at}=this.pen(c), paper='#fffdf5';
    path('M-36 8Q-117 -4 -110 99L-133 160Q-72 147 -9 163L-24 66Q-35 36 -36 8Z',5,'#302e2b');
    path('M-108 84Q-85 52 -83 42M-94 129L-82 95M-70 151L-50 74',3,null,'#d2ccbe');
    at(0,Math.sin(t/260)*2-(warn?16:0),1,()=>{
      path('M-52 0Q-51 -60 18 -34L32 -12Q49 23 77 11Q77 35 26 23L28 43Q20 68 -9 45L-43 22Q-68 41 -61 5Z',4,paper);
      oval(9,-6,13,13,paper);oval(13,-4,5,6,'#211f1b');
      path('M-6 -19L24 -11M-32 5L-24 9L-31 16M29 14L41 18M-16 14Q-11 20 1 17',3);
      oval(50,22,3,3,'#211f1b');
      oval(7,32,18,chew?6+5*Math.sin(t/49):10,'#211f1b');
      if(chew>.6) path('M5 36Q30 56 40 29Q30 39 7 30Z',2,'#eee9db');
      at(-16-94*drop,-28+145*drop,1,()=>{
        path('M-70 -2L-34 -17L-53 -69L-79 -59Q-61 -112 -12 -67L21 -23L69 -16Q19 13 -70 -2Z',4,'#242322');
        path('M-36 -34L11 -42L22 -23L-31 -15Z',2,drop?'#111':'#eee9db');
        if(drop) path('M0 -24Q29 -7 68 1L42 7L63 22L-4 -13Z',2,'#141310','#837b70');
      },drop*1.17);
    });
    at(-55,57,1,()=>path('M0 0Q30 23 68 10L120 1L73 16L109 18L68 23L94 33L56 26L7 31Z',3,paper),warn?-.55:0);
  },
  // 大锅前沿遮住下沉的人物。
  pot(c,t,sink){
    const {path,oval}=this.pen(c);
    oval(0,0,73,14,'#1c1b19');
    if(sink==null) for(let i=0;i<5;i++){
      const u=(t/1050+i*.21)%1;
      oval(-45+i*22+Math.sin(u*8)*4,-u*51,3+6*u,4+5*u,'#fffdf5');
    }
    else if(sink>.78) oval(0,-(sink-.78)*260,12,12,'#fff');
    path('M-65 2Q-90 81 0 79Q90 81 65 2Q0 23 -65 2Z',4,'#302e2b');
    path('M-55 23Q-59 41 -44 54M-45 25L-44 33',3,null,'#eee9db');
    path('M-46 68L-54 87M46 68L54 87',7);
  },
  scene(c,s,t){
    const {at,path,oval}=this.pen(c);
    if(s.zoom){
      at(175+145*s.zoom,138-7*s.zoom,1+4.6*s.zoom,()=>this.hag(c,t));
      return;
    }
    path('M16 295Q302 284 620 294M180 302H405',2);
    if(!s.won && s.sink==null) at(469,162,1,()=>this.wheel(c,s.angle));
    at(175,138,.93,()=>this.hag(c,t,s.won?Math.min(1,(t-(s.start??=t))/750):0));
    if(s.sink!=null){
      const u=Math.min(1,Math.max(0,(s.sink-.24)*2));
      c.save();c.clip(new Path2D('M0 0H640V219H0Z'));
      this.traveler(c,244,203+u*138,1.12,Game.story,s.sink>.13);
      c.restore();
      at(0,-Math.max(0,s.sink-.22)*70,1,()=>path('M135 182L201 112L253 119M243 117L251 126',6));
    } else this.traveler(c,s.won?455:321,293,.9,Game.story);
    at(197,222,.84,()=>this.pot(c,t,s.sink));
    if(s.cut && s.fall<1){
      const u=s.fall;
      at(307-u*103,249-90*Math.sin(u*Math.PI)-30*u,1,()=>{
        if(u<.55 && s.cut==='shadow') oval(0,0,18,5,'#222');
        else if(u<.55 && s.cut==='eye') oval(0,0,6,6,'#fff');
        else if(u<.55) path(s.cut==='foot'?'M0 -10V9H9':'M-9 -8L4 8L10 2',6);
        else for(let i=0;i<6;i++) oval(Math.cos(i)*u*18,Math.sin(i)*u*17,8*(1-u),9*(1-u),'#222');
      },u*7);
    }
  },
  // 战斗画布中直接记录锅沿和嘴的位置，适配缩放和进场动作。
  enemy(c,s){
    const {at}=this.pen(c), w=Witch;
    const point=(x,y)=>new DOMPoint(x,y).matrixTransform(c.getTransform());
    const chew=w.chewing==null?0:(s.now-w.chewing)/w.c.chew;
    at(412,56,.39,()=>{
      c.scale(-1,1);
      w.mouth=point(7,32);
      this.hag(c,s.now,s.defeat,chew>.45 && chew<1?chew:0,w.cast-s.now<w.c.warn);
    });
    w.rim=point(371,96);
    at(371,96,.32,()=>this.pot(c,s.now));
  },
  attach(){
    const el=Witch.overlay=document.createElement('canvas');
    el.className='witchReach';
    document.body.append(el);
  },
  // 伸手路线只经过战斗画布与标题栏，不覆盖棋盘或键盘。
  reach(now){
    const w=Witch,el=w.overlay;
    if(!el || !w.rim) return;
    // 平静期不反复清空全屏，也不测量布局。
    if(!w.drawing && w.due-now>w.c.reach && !w.retreat && w.chewing==null) return;
    w.drawing=true;
    const c=el.getContext('2d'),cfg=w.c;
    if(el.width!==innerWidth || el.height!==innerHeight){el.width=innerWidth;el.height=innerHeight;}
    c.clearRect(0,0,el.width,el.height);
    const left=Weapons.stunned?Infinity:w.due-now,hearts=document.getElementById('hearts').children;
    Array.from(hearts).forEach((h,i)=>h.classList.toggle('shivering',i===Game.hp-1 && left<=cfg.shake && !Magic.pause));
    const chew=w.chewing==null?2:(now-w.chewing)/cfg.chew;
    const retreat=w.retreat, out=retreat?retreat.amount*Math.max(0,1-(now-retreat.start)/190):0;
    const u=Math.max(out,1-left/cfg.reach,1-chew*2,0);
    if(!u && chew>=1) {
      w.drawing=false;
      w.chewing=w.retreat=null;
      return;
    }
    const battle=document.getElementById('battle'),r=battle.getBoundingClientRect();
    const heart=hearts[Game.hp-(chew<1?0:1)]||hearts[0],h=heart.getBoundingClientRect();
    const pos=p=>[r.x+p.x*r.width/battle.width,r.y+p.y*r.height/battle.height];
    const [x,y]=pos(w.rim),[mx,my]=pos(w.mouth),ex=h.x+h.width/2,ey=h.y+h.height/2;
    const {at,path,oval}=this.pen(c);
    const points=chew<1?[[mx,my],[r.right+10,my],[r.right+10,ey],[ex,ey]]:
      [[x,y],[r.right+10,y-17],[r.right+10,ey],[ex,ey]];
    let d='M'+points[0].join(' '),px,py;
    for(let j=0;j<3;j++){
      const f=Math.min(1,Math.max(0,u*3-j));
      const [a,b]=points[j],[v,z]=points[j+1];
      px=a+(v-a)*f;py=b+(z-b)*f;
      d+='L'+px+' '+py;
      if(f<1) break;
    }
    path(d,12);path(d,7,null,'#f8f6e9');
    if(chew<.55) path('M'+ex+' '+ey+'Q'+px+' '+(py+32)+' '+px+' '+py,3,null,'#789633');
    at(px,py,.77,()=>{
      path('M6 5L-16 13L-4 1L-26 -5L-6 -7L-18 -19L6 -9Z',3,'#fffdf5');
      for(const i of [-21,-12]) oval(i,6+(now/30-i)%23,2,5,'#89a945','#506721');
      if(chew<.62){c.fillStyle='#c23235';c.font=Config.phone.matches?'bold 26px "Warrior Heart",serif':'bold 26px serif';c.fillText('♥',-12,7);}
    });
  }
};
