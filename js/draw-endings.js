const EndingArt = (() => {
  const ink='#1b1b1b', paper='#f5f5f2', red='#af1721';
  let c, age, t, story, gear, index;
  const clamp=x=>Math.max(0,Math.min(1,x));
  // 平滑进出，给停住的镜头留出阅读时间。
  function ease(x) {
    x=clamp(x);
    return x*x*(3-2*x);
  }

  // 局部坐标系里旋转关节和场景。
  function at(x,y,k,paint,angle=0) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(k,k);
    paint();
    c.restore();
  }

  // 线条和填充共享轮廓，复制一层轻微错开的铅笔线。
  function path(d,w=3,fill='',color=ink) {
    const p=new Path2D(d);
    c.save();
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (w) {
      c.lineWidth=w;
      c.strokeStyle=color;
      c.stroke(p);
      c.translate(.7,-.8);
      c.globalAlpha*=.22;
      c.lineWidth=w*.45;
      c.stroke(p);
    }
    c.restore();
  }

  // 天光、眼睛与散落的尘埃。
  function oval(x,y,rx,ry,color) {
    c.save();
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
    c.restore();
  }

  // 覆盖全幅，支持从白光淡入或转黑。
  function wash(color,alpha=1) {
    c.save();
    c.globalAlpha*=clamp(alpha);
    c.fillStyle=color;
    c.fillRect(-40,-40,1360,800);
    c.restore();
  }

  // 石砌拱门的两扇门板绕外沿打开，光束落到前景。
  function gate(open=0) {
    wash('#bcbcb9');
    for(let i=0;i<9;i++){
      const y=i*61;
      path('M0 '+y+' q640 8 1280 -2',1,'','#8a8a87');
      for(let x=i%2*112;x<1280;x+=226) path('M'+x+' '+y+'l-3 60',1,'','#888');
    }
    path('M0 535Q620 520 1280 538V720H0Z',3,'#dededb');
    for(let i=0;i<70;i++) path('M'+(i*233%1280)+' '+(540+i*51%180)+'l'+(8+i%31)+' -2',1,'','#989898');
    at(640,528,1,()=>{
      const arch='M-221 0V-340Q0 -660 221 -340V0Z';
      path('M-264 2V-350Q0 -730 264 -350V2Z',5,'#666');
      path(arch,6,'#fff');
      c.save();
      c.clip(new Path2D(arch));
      for(const side of [-1,1]){
        at(side*222,0,1,()=>{
          c.scale(-side*(1-open*.93),1);
          path('M0 0V-530H222V0Z',4,'#252525');
          for(let i=0;i<12;i++) path('M'+i*19+' 0l2 -510',1.6,'','#494949');
          for(const y of [-300,-80]) path('M0 '+y+'h185l17 10 -17 9H0Z',3,'#565656');
          oval(185,-180,15,17,'#aaa');
          oval(185,-180,9,11,ink);
        });
      }
      c.restore();
      if(open>0) {
        c.globalAlpha=.65*open;
        path('M-'+200*open+' 0H'+200*open+'L560 210H-560Z',0,'#fff');
        for(let i=0;i<52;i++) oval((i*83%490)-245,-(i*71+age/37)%390,2,2,paper);
      }
    });
    for(const x of [356,906]) for(let i=0;i<38;i++) path('M'+x+' '+(166+i*10)+'l18 -12',1);
  }

  // 头巾和脸共用画法，用俯仰角表现抬头。
  function head(look=0,feral=false,bare=false) {
    if(!bare) path('M-24 -6Q-52 -24 -66 -9L-33 1L-58 18Q-34 19 -21 5Z',3,ink);
    oval(0,0,34,34,ink);
    oval(0,0,30,30,paper);
    if(!bare) path('M-31 -3L30 -14M-30 -11L25 -21',3);
    for(const x of [8,22]) oval(x,8-look*9,3,5,feral?red:ink);
  }

  // 裂缝两侧分别落下，戴面具时反向拼合。
  function mask(split) {
    for(const side of [-1,1]) at(side*split*92,split*43,1,()=>{
      c.scale(side,1);
      path('M0 -40L28 -32L55 -59L43 -15L33 29L0 46L7 16L-2 4L6 -12Z',3,'#424242');
      path('M8 -4L33 -13L23 3L10 6Z',2,paper);
      path('M13 24L27 13M12 33L29 20',2,'','#aaa');
    },side*split*.85);
  }

  // 装备仍用战斗里同一顶头盔、盾和剑，战斗姿态换为垂剑行走。
  function warrior(x,y,k,pose='',step=0) {
    at(x,y,k,()=>{
      const sit=pose==='sit'||pose==='monster', sway=Math.sin(age/150)*step*19;
      // 逆光勾边，深色门板前也能分辨四肢。
      c.shadowBlur=4;
      c.shadowColor='#ffffffae';
      if(!story.shadow) oval(0,1,48,5,'#2224');
      path(sit?'M0 -43L42 -36L44 0':'M0 -55L'+(22-sway)+' 0',7);
      if(story.foot){
        const x=sit?-34:-11+sway/2,y=sit?-17:-26;
        path((sit?'M0 -43L':'M0 -55L')+x+' '+y,7);
        path('M'+x+' '+y+'L'+(sit?-5:x)+' 0',4);
        WitchArt.wrap(c,x,y,1);
      } else path(sit?'M0 -43L-34 -17L-5 0':'M0 -55L'+(-22+sway)+' 0',7);
      c.translate(0,(sit?12:0)-Math.abs(sway*.22));
      path(story.hand?'M0 -55L0 -112M0 -93L-15 -80':'M0 -55L0 -112M0 -93L-37 -61',7);
      if(story.hand) WitchArt.wrap(c,-15,-80,1);
      if(pose==='lift') {
        // 手沿面具外侧从地面抬到脸旁。
        path('M0 -92L'+(74-32*t)+' '+(-54-38*t)+'L'+(95-63*t)+' '+(-34-96*t),7);
      } else path(pose==='hold'?'M0 -92L65 -72':'M0 -92L32 -62',7);
      if(pose!=='monster') at(0,-138,1,()=>head(.35,false,pose==='bare'));
      if(pose!=='monster' && pose!=='bare') at(-126,-214,1.45,()=>GearArt.helmet(c,gear.head));
      if(story.eye && pose!=='monster') WitchArt.patch(c,8,-133,1.1);
      if(story.hand) at(-27,-80,.95,()=>at(-59,-81,1,()=>GearArt.shield(c,gear.shield)),-.65);
      else at(-95,-141,1,()=>GearArt.shield(c,gear.shield));
      at(-34,-59,.85,()=>{
        c.translate(-135,-76);
        GearArt.blade(c,gear.weapon,age,(d,w)=>path(d,w,'',c.strokeStyle),true);
      },-2.8);
      if(story.compass==='带走') at(12,-56,.21,()=>compass(0));
      if(pose==='sit') at(0,-135+1.8*Math.sin(age/590),1,()=>mask(0));
    });
  }

  // 罗盘的针与表盘分别转动。
  function compass(angle) {
    oval(0,0,55,55,ink);
    oval(0,0,50,50,paper);
    for(let i=0;i<32;i++) at(0,0,1,()=>path(i%4?'M0 -49V-45':'M0 -50V-39',1.4),i*Math.PI/16);
    at(0,0,1,()=>{
      path('M0 -38L9 0L0 38L-9 0Z',2);
      path('M0 -38L9 0H-9Z',1,ink);
      oval(0,0,3,3,paper);
    },angle);
  }

  // 公主转身时镜像脸部，牵手时补足两人间的手臂。
  function princess(x,y,k,smile=false,hold=false) {
    if(story.princess!=='救了') return;
    at(x,y,k,()=>{
      if(smile) c.scale(-1,1);
      oval(0,-57,15,15,paper);
      path('M0 -43L-16 -17L16 -17Z',0,paper);
      Princess.figure(c,false);
      if(smile) path('M0 -51Q5 -46 10 -51',1.5);
      if(hold) path('M-15 -28L-33 -36',3);
    });
  }

  // 阿比保持原来的耳朵和尾巴，坐下和睡眠另画身体。
  function dog(x,y,k,pose='') {
    if(story.abby!=='救了') return;
    at(x,y,k,()=>{
      if(pose==='sleep'||pose==='sit') {
        if(pose==='sleep') c.scale(1,.55+.025*Math.sin(age/350));
        path('M-14 0Q-14 -14 1 -16L8 0ZM-14 0Q-24 1 -24 -6',2,paper);
        oval(6,-21,10,10,ink);
        oval(6,-21,8,8,paper);
        oval(-1,-20,4,9,ink);
        path(pose==='sleep'?'M8 -21q2 2 4 0':'M10 -23v3',2);
        return;
      }
      if(pose==='back') c.scale(-1,1);
      Princess.dog(c,age,pose==='bark');
      if(pose==='growl') path('M27 -24l8 -6M28 -19h10M27 -14l9 5',2);
    });
  }

  // 开场的旧勇士，接着切到门缝。
  function common() {
    const u=ease(t*1.45);
    if(index===2) {
      gate(u);
      warrior(524,565,.94);
      princess(680,563,1.75);
      dog(410,575,2);
      return;
    }
    gate();
    wash(paper,.72);
    at(678,469,index?3.9:2.2,()=>{
      path('M-38 -15L-113 0L-167 -31M-109 -1L-177 9M-67 -9L-48 13L0 16',6);
      at(-18,-37-index*20*u,1,()=>{
        head(index?u:0);
        if(!index) mask(u);
      },index?.6-u:1.2);
    });
    if(!index) {
      warrior(210,540,1.6);
      dog(86,553,2);
    }
  }

  // 公主身后拉长的影子，角从影子中伸出。
  function shadow(x,y,k,horns) {
    at(x,y,k,()=>{
      c.scale(1,-1);
      path('M-18 0L-60 150L-32 175Q-90 275 0 288Q90 275 32 175L60 150L18 0Z',0,ink);
      for(const side of [-1,1]) at(side*38,248,horns,()=>{
        c.scale(side,1);
        path('M-22 6Q42 8 60 74Q3 51 -22 22Z',0,ink);
      });
    });
  }

  // 松手、回望、影子掠过镜头，最后只留门外的人。
  function guide() {
    gate(index===3?1-t:1);
    if(index===0) {
      warrior(426,558,1.1,'hold');
      princess(562+t*100,558-110*t,2-t*.6,false,t<.1);
      dog(334+Math.sin(age/35)*2,558,2,'growl');
    } else if(index===3) {
      warrior(620,574,1.4);
      dog(510,570,2.3,'sit');
    } else {
      if(story.princess!=='救了') {
        wash(ink,index===1?t*.4:.4+.6*t);
        return;
      }
      // 门后的浅色砖墙承接倒影，墙缝留在角和头部后面。
      at(640,528,1,()=>{
        c.clip(new Path2D('M-214 0V-338Q0 -647 214 -338V0Z'));
        for(let row=0;row<8;row++) {
          const y=-row*62;
          path('M-220 '+y+'h440 M'+(row%2?'-100 ':'0 ')+y+'v-62',2,'','#dedbd3');
        }
      });
      const zoom=index===2?4*t:0;
      shadow(640,517+228*zoom,1.29+zoom,index===2?1:.72+.28*t);
      if(index===1) princess(640,528,2.4,t>.28);
      else wash(ink,ease((t-.68)*4));
    }
  }

  // 失控沿用吞食时的张嘴、吸入和三次咀嚼节奏。
  function rampage() {
    if(index===0) {
      gate(1);
      warrior(520,550,1.5,'hold');
      princess(710+5*Math.sin(age/160),550,2.9,false,true);
      dog(335,564,2);
    } else if(index===1) {
      wash('#555');
      at(602,328,7+t,()=>{
        head(.5,true);
        if(story.eye) WitchArt.patch(c,8,4,1.1);
        at(-126,-76,1.45,()=>GearArt.helmet(c,gear.head));
        path('M20 17l-'+(12+20*t)+' 1l-5 -4l-2 4',1.6,'',red);
      });
    } else if(index===2) {
      const s={mouth:.4,now:age};
      Anim.eat(s,clamp(age/Config.pull.eatMs));
      wash(ink);
      at(744,310,13,()=>{
        c.scale(1,Math.max(.01,s.mouth*.64));
        drawFangs(c,s,(d,w,f)=>path(d,f?0:w,f?c.fillStyle:''),ink,red,paper);
      });
      c.shadowColor=paper;
      c.shadowBlur=5;
      at(312+410*s.swallow,425-118*s.swallow,3*(1-s.swallow),()=>princess(0,0,1));
      c.shadowBlur=0;
      if(s.swallow>=1) {
        wash('#000');
        // 闭嘴后只剩黑场，暗边随三次咀嚼震动。
        const jolt=Config.pull.cheekPx*s.cheek;
        oval(640+jolt,335+jolt,528+jolt,287+jolt,'#0a0a0a');
      }
    } else {
      gate();
      warrior(634,557,1.48,'monster');
      at(636,375+6*Math.sin(age/205),1.72,()=>{
        head(.1,true);
        if(story.eye) WitchArt.patch(c,8,7,1.1);
        at(-126,-76,1.45,()=>GearArt.helmet(c,gear.head));
        path('M-23 13Q5 25 28 13L20 27H-13Z',2,ink);
        path('M11 21L32 17L38 30L27 26L23 35L17 28L12 33Z',2,paper);
      });
      dog(990+Math.sin(age/32)*3,526,2);
      path('M903 550L932 495L986 483L1021 552Z',4,'#777');
    }
  }

  // 无人应答的荒原与新守门人。
  function keeper() {
    if(index===1) {
      wash('#ddd');
      at(-100*t,0,1,()=>{
        path('M0 406Q390 303 833 389T1500 374V720H0Z',3,paper);
        for(let i=0;i<32;i++) at(i*47,420+i*53%188,.4+i%6*.16,()=>path('M-9 0L39 -2M0 0L12 -24L21 -2M-24 2L-31 -13',2));
      });
      return;
    }
    gate(index===0?1-t:0);
    warrior(640,562,1.5,index===3?'sit':index===2?'lift':'');
    if(index===2) at(640+93*(1-t),505-150*t,1.5,()=>mask((1-t)*.56));
    if(index===3) dog(770,572,2.6,'sleep');
    if(index===0) wash(paper,.25*(1-t));
  }

  // 火光后是无休无止的棋盘，再切回最初的牢房。
  function hell() {
    if(index===0) {
      gate(1);
      warrior(560+80*t,570-188*t,1.5-t,'',1);
      dog(390,567,2,'sit');
      wash('#fff',t);
    } else if(index===1) {
      wash('#240707');
      for(let i=0;i<58;i++) at(i*23,500,1,()=>{
        const h=245+135*Math.sin(age/300+i*21);
        path('M-40 0Q30 -105 -4 -'+h+'Q95 -55 50 0Z',2,i%2?red:'#75191a','#471010');
      });
      for(let i=0;i<36;i++) at(47+i%12*109,215+Math.floor(i/12)*144,.66,()=>{
        at(0,Math.sin(i+age/250)*6,.85,()=>head());
        path('M0 29V87M-53 66H53L77 142H-77Z',4,paper);
        for(let j=1;j<5;j++) path('M-55 '+(66+j*15)+'h110M'+(j*22-55)+' 68v72',1);
        path('M0 44L39 77L'+(16*Math.sin(age/120+i))+' 98',5);
      });
      warrior(626,600,1.25);
      wash('#fff',1-t);
    } else if(index===2) {
      gate(1-ease(t*2));
      wash(red,.35);
      at(640,333,1.5,()=>path('M-26 0V-36Q0 -84 26 -36V0M-43 0H43V70H-43Z',9,paper));
      wash('#000',ease((t-.65)*3));
    } else {
      wash('#101010');
      at(638,357,4,()=>{
        c.globalAlpha=.18+.82*t;
        head();
        if(story.eye) WitchArt.patch(c,8,8,1.1);
        for(const x of [8,22]) oval(x,8,4,6*(1-t),paper);
      },.42-t*.38);
    }
  }

  // 按镜头的独立时间绘制，收集册可以直接取任意帧。
  function draw(canvas,shot,ms) {
    c=canvas.getContext('2d');
    age=ms;
    t=ease(ms/Config.endings.motionMs);
    index=shot.index;
    story=shot.snap.story;
    gear=Object.fromEntries(Gear.slots.map(k=>[k,Config.gear[k][shot.snap.gear[k]]]));
    c.save();
    c.scale(canvas.width/1280,canvas.height/720);
    c.lineCap=c.lineJoin='round';
    c.fillStyle=c.strokeStyle=ink;
    wash(paper);
    if(shot.branch>=10) FerryArt.scene({branch:shot.branch,c,t,index,story,at,path,oval,wash,head,princess,ease});
    else if(shot.branch>=6) drawAftermath({branch:shot.branch,c,age,t,index,story,at,path,oval,wash,warrior,princess,dog,compass,ease,head,gate,shadow,mask});
    else if(shot.branch===1) drawHome({c,age,t,index,story,at,path,oval,wash,warrior,princess,dog,compass,ease,head});
    else [common,null,rampage,guide,keeper,hell][shot.branch]();
    c.restore();
  }

  // 封面唯一一片彩色叶子。
  function leaf(canvas,now) {
    const ctx=canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1,0,0,1,246,253);
    ctx.rotate(-.4+.25*Math.sin(now/240)*Math.max(0,Math.cos(now/1450)));
    ctx.fillStyle='#71a748';
    ctx.fill(new Path2D('M0 0Q8 -32 42 -9Q25 12 0 0'));
    ctx.strokeStyle='#304a21';
    ctx.lineWidth=2;
    ctx.stroke(new Path2D('M-6 2L29 -8'));
    ctx.restore();
  }
  return {draw,leaf};
})();
